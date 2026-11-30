export type VerificationStatus = 'verified' | 'call_verified' | 'stale' | 'unverified';
export type LanguageCode = 'en' | 'hi' | 'hinglish' | 'regional';
export type UnitType = 'ml' | 'l' | 'g' | 'kg' | 'pcs' | 'pack';

export interface Shop {
  id: string;
  retailerId: string;
  name: string;
  city: string;
  locality: string;
  address: string;
  lat: number;
  lng: number;
  distanceKm: number;
  isActive: boolean;
  deliveryAvailable: boolean;
  pickupAvailable: boolean;
  freeDeliveryMinOrder: number;
  estimatedDeliveryMins: number;
  openingHours: string;
}

export interface Brand {
  id: string;
  name: string;
  normalizedName: string;
  aliases: string[];
}

export interface Category {
  id: string;
  name: string;
  normalizedName: string;
}

export interface Product {
  id: string;
  canonicalName: string;
  normalizedName: string;
  categoryId: string;
  description: string;
  isVerified: boolean;
  verificationMethod: string;
  sourceId: string;
  updatedAt: string;
}

export interface ProductVariant {
  id: string;
  productId: string;
  brandId: string;
  variantName: string;
  packageSize: number;
  unit: UnitType;
  barcode?: string;
  attributes: Record<string, string>;
  embedding: number[];
  embeddingModel: string;
  embeddingVersion: string;
  isVerified: boolean;
}

export interface ProductAlias {
  id: string;
  productId: string;
  brandId?: string;
  alias: string;
  language: LanguageCode;
  region: string;
  normalizedAlias: string;
  source: string;
  confidence: number;
  embedding: number[];
  createdAt: string;
}

export interface ShopInventory {
  id: string;
  shopId: string;
  variantId: string;
  inStock: boolean;
  stockQuantity: number | null;
  sourceId: string;
  verificationStatus: VerificationStatus;
  verificationMethod: string;
  confidence: number;
  lastVerifiedAt: string | null;
  updatedAt: string;
}

export interface ProductPrice {
  id: string;
  shopId: string;
  variantId: string;
  price: number;
  mrp?: number;
  currency: 'INR';
  sourceId: string;
  verificationStatus: VerificationStatus;
  verificationMethod: string;
  confidence: number;
  updatedAt: string;
}

export type DocumentType =
  | 'shop_profile'
  | 'opening_hours'
  | 'delivery_policy'
  | 'pickup_policy'
  | 'return_policy'
  | 'product_catalog'
  | 'supplier_catalog'
  | 'faq'
  | 'verified_call_info';

export interface KnowledgeDocument {
  id: string;
  shopId: string | null;
  documentType: DocumentType;
  title: string;
  sourceType: string;
  sourceReference: string;
  content: string;
  language: LanguageCode;
  version: number;
  verificationStatus: VerificationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeChunk {
  id: string;
  documentId: string;
  shopId: string | null;
  content: string;
  chunkIndex: number;
  metadata: Record<string, string | number | boolean>;
  embedding: number[];
  createdAt: string;
}

export interface DataSource {
  id: string;
  sourceType: 'csv' | 'excel' | 'pdf' | 'manual' | 'call_verification' | 'api' | 'pos_sync';
  sourceName: string;
  ownerId: string;
  trustLevel: 'high' | 'medium' | 'low' | 'unverified';
  lastSyncedAt: string;
  createdAt: string;
}

export interface IngestionJob {
  id: string;
  sourceType: 'csv' | 'excel' | 'pdf' | 'call_transcript';
  sourceReference: string;
  status: 'pending' | 'processing' | 'awaiting_review' | 'completed' | 'failed';
  totalRecords: number;
  processedRecords: number;
  failedRecords: number;
  errorDetails: string[];
  startedAt: string;
  completedAt: string | null;
}

export interface EmbeddingJob {
  id: string;
  entityType: 'product_variant' | 'product_alias' | 'knowledge_chunk';
  entityId: string;
  modelName: string;
  modelVersion: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  retryCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface HumanReviewItem {
  id: string;
  ingestionJobId: string;
  rawName: string;
  normalizedName: string;
  suggestedProductId: string | null;
  suggestedVariantId: string | null;
  suggestedLabel: string;
  confidence: number;
  status: 'pending' | 'approved' | 'rejected';
  brand?: string;
  packageSize?: number;
  unit?: UnitType;
  price?: number;
  shopId?: string;
  createdAt: string;
}

export interface CallVerificationResult {
  id: string;
  shopId: string;
  productId: string;
  variantId: string;
  callProvider: 'exotel';
  transcriptReference: string;
  extractedInStock: boolean;
  extractedPrice: number | null;
  extractedQuantity: number | null;
  extractedAlternatives: string[];
  verificationStatus: 'verified' | 'uncertain' | 'failed';
  confidence: number;
  verifiedAt: string;
}

export interface OrderRecord {
  id: string;
  orderCode: string;
  customerId: string;
  shopId: string;
  shopName: string;
  items: Array<{
    variantId: string;
    label: string;
    quantity: number;
    unitPrice: number;
    verificationSource: string;
  }>;
  totalAmount: number;
  deliveryPartner?: string;
  deliveryFee?: number;
  status: 'confirmed' | 'accepted' | 'rejected' | 'dispatched' | 'delivered';
  createdAt: string;
}

export type BusinessRoleType =
  | 'retailer'
  | 'supplier'
  | 'delivery_provider'
  | 'service_provider'
  | 'inventory_manager';

export interface MultiRoleBusiness {
  id: string;
  name: string;
  city: string;
  locality: string;
  verificationStatus: 'pending' | 'verified' | 'suspended';
  roles: BusinessRoleType[];
  linkedShopId?: string;
}

export interface WholesaleCatalogItem {
  id: string;
  supplierBusinessId: string;
  supplierName: string;
  variantId: string;
  variantLabel: string;
  bulkPrice: number;
  moq: number;
  warehouseStock: number;
  updatedAt: string;
}

export interface B2BProcurementRequest {
  id: string;
  requestCode: string;
  buyerBusinessId: string;
  buyerName: string;
  supplierBusinessId: string;
  supplierName: string;
  variantId: string;
  variantLabel: string;
  quantity: number;
  unitBulkPrice: number;
  totalAmount: number;
  status: 'requested' | 'accepted' | 'rejected' | 'dispatched' | 'received';
  createdAt: string;
}

export type ServiceCategory =
  | 'electrician'
  | 'plumber'
  | 'mechanic'
  | 'salon'
  | 'cleaning'
  | 'photographer'
  | 'ac_repair'
  | 'home_maintenance';

export interface ServiceOffering {
  id: string;
  providerBusinessId: string;
  providerName: string;
  category: ServiceCategory;
  title: string;
  locality: string;
  distanceKm: number;
  baseVisitFee: number;
  availableToday: boolean;
  verificationStatus: VerificationStatus;
}

export interface ServiceBooking {
  id: string;
  bookingCode: string;
  customerId: string;
  serviceId: string;
  serviceTitle: string;
  providerBusinessId: string;
  providerName: string;
  scheduledSlot: string;
  address: string;
  estimatedFee: number;
  status: 'requested' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  createdAt: string;
}

export interface CourierPartner {
  id: string;
  partnerType: 'independent' | 'business_fleet' | 'third_party_api';
  providerName: 'internal' | 'porter' | 'dunzo' | 'shadowfax';
  displayName: string;
  vehicleType: string;
  city: string;
  isAvailable: boolean;
  totalEarningsInr: number;
}

export interface DeliveryAssignment {
  id: string;
  assignmentCode: string;
  sourceType: 'b2c_order' | 'b2b_procurement';
  sourceId: string;
  courierPartnerId: string | null;
  courierName: string | null;
  providerMode: 'independent' | 'third_party_api';
  pickupAddress: string;
  dropoffAddress: string;
  payoutInr: number;
  status: 'open' | 'assigned' | 'picked_up' | 'in_transit' | 'delivered' | 'failed';
  podOtp: string;
  createdAt: string;
  deliveredAt?: string;
}

export interface PlatformDispute {
  id: string;
  referenceCode: string;
  raisedBy: string;
  reason: string;
  status: 'open' | 'investigating' | 'resolved';
  createdAt: string;
}

export interface PlatformCommission {
  vertical: 'b2c_retail' | 'b2b_wholesale' | 'local_services' | 'courier_logistics';
  commissionPercent: number;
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

export interface ShopSaleTransaction {
  id: string;
  time: string;
  amount: number;
  items: string;
  mode: 'Cash' | 'UPI';
  customer: string;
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
  recentTransactions: ShopSaleTransaction[];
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

export interface ShopBasketItem {
  requestedItem: string;
  variantId?: string;
  variantName?: string;
  packageSize?: number;
  unit?: string;
  price: number | null;
  inStock: boolean;
  status?: VerificationStatus;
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

