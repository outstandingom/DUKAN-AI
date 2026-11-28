import type { DocumentType, LanguageCode, VerificationStatus } from '../../types/domain.ts';

export interface ProductSearchQuery {
  rawQuery: string;
  shopId?: string;
  brand?: string;
  category?: string;
  packageSize?: number;
  unit?: string;
  language?: LanguageCode;
  maxDistanceKm?: number;
  deliveryOnly?: boolean;
  userLat?: number;
  userLng?: number;
  limit?: number;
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
  freeDeliveryMinOrder: number;
  estimatedDeliveryMins: number;
  openingHours: string;
  price: number | null;
  inStock: boolean;
  stockQuantity: number | null;
  verificationStatus: VerificationStatus;
  lastUpdatedAt: string;
  rrfScore: number;
  matchReasons: string[];
  requestedQuantity?: number;
  estimatedTotal?: number;
}

export interface KnowledgeQuery {
  rawQuery: string;
  shopId?: string;
  documentType?: DocumentType;
  language?: LanguageCode;
  verificationStatus?: VerificationStatus;
  limit?: number;
}

export interface RetrievedKnowledge {
  chunkId: string;
  documentId: string;
  shopId: string | null;
  documentType: DocumentType;
  title: string;
  content: string;
  relevanceScore: number;
  verificationStatus: VerificationStatus;
  lastUpdatedAt: string;
}

export interface AvailabilityResult {
  shopId: string;
  productId: string;
  variantId: string;
  inStock: boolean;
  stockQuantity: number | null;
  verificationStatus: VerificationStatus;
  verificationMethod: string;
  lastVerifiedAt: string | null;
  isStale: boolean;
}

export interface PriceResult {
  shopId: string;
  productId: string;
  variantId: string;
  price: number;
  mrp?: number;
  currency: 'INR';
  verificationStatus: VerificationStatus;
  updatedAt: string;
}

export interface CommerceRetrievalService {
  searchProducts(query: ProductSearchQuery): Promise<ProductMatch[]>;
  searchKnowledge(query: KnowledgeQuery): Promise<RetrievedKnowledge[]>;
  searchShopPolicies(shopId: string, query: string): Promise<RetrievedKnowledge[]>;
  getCurrentAvailability(shopId: string, productIds: string[]): Promise<AvailabilityResult[]>;
  getCurrentPrices(shopId: string, productIds: string[]): Promise<PriceResult[]>;
}
