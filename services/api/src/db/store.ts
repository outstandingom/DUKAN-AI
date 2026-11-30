import type {
  B2BProcurementRequest,
  Brand,
  CallVerificationResult,
  Category,
  CourierPartner,
  DataSource,
  DeliveryAssignment,
  HumanReviewItem,
  IngestionJob,
  KnowledgeChunk,
  KnowledgeDocument,
  MultiRoleBusiness,
  OrderRecord,
  PlatformCommission,
  PlatformDispute,
  Product,
  ProductAlias,
  ProductPrice,
  ProductVariant,
  ServiceBooking,
  ServiceOffering,
  Shop,
  ShopDailyReport,
  ShopInventory,
  ShopSalesSummary,
  ShopSaleTransaction,
  StaffMember,
  UnitType,
  WholesaleCatalogItem,
} from '../types/domain.ts';
import {
  EMBEDDING_MODEL_NAME,
  EMBEDDING_MODEL_VERSION,
  EmbeddingGenerationService,
} from '../modules/data-ingestion/embedding-generation.service.ts';

export class CommerceStore {
  readonly shops: Shop[] = [];
  readonly brands: Brand[] = [];
  readonly categories: Category[] = [];
  readonly products: Product[] = [];
  readonly variants: ProductVariant[] = [];
  readonly aliases: ProductAlias[] = [];
  readonly inventory: ShopInventory[] = [];
  readonly prices: ProductPrice[] = [];
  readonly knowledgeDocuments: KnowledgeDocument[] = [];
  readonly knowledgeChunks: KnowledgeChunk[] = [];
  readonly dataSources: DataSource[] = [];
  readonly ingestionJobs: IngestionJob[] = [];
  readonly reviewQueue: HumanReviewItem[] = [];
  readonly callVerifications: CallVerificationResult[] = [];
  readonly orders: OrderRecord[] = [];
  readonly businesses: MultiRoleBusiness[] = [];
  readonly wholesaleCatalog: WholesaleCatalogItem[] = [];
  readonly procurementRequests: B2BProcurementRequest[] = [];
  readonly serviceOfferings: ServiceOffering[] = [];
  readonly serviceBookings: ServiceBooking[] = [];
  readonly courierPartners: CourierPartner[] = [];
  readonly deliveryAssignments: DeliveryAssignment[] = [];
  readonly disputes: PlatformDispute[] = [];
  readonly commissions: PlatformCommission[] = [];
  readonly staffMembers: StaffMember[] = [];
  readonly salesTransactions: ShopSaleTransaction[] = [];

  private readonly embedder: EmbeddingGenerationService;

  constructor(embedder = new EmbeddingGenerationService()) {
    this.embedder = embedder;
    this.seed();
  }

  private seed() {
    const now = new Date().toISOString();

    this.dataSources.push(
      { id: 'src-pos-gupta', sourceType: 'pos_sync', sourceName: 'Gupta Kirana POS Sync', ownerId: 'ret-gupta', trustLevel: 'high', lastSyncedAt: now, createdAt: now },
      { id: 'src-csv-sharma', sourceType: 'csv', sourceName: 'Sharma Supermart Catalog CSV', ownerId: 'ret-sharma', trustLevel: 'medium', lastSyncedAt: '2026-11-20T10:00:00.000Z', createdAt: '2026-11-20T10:00:00.000Z' },
      { id: 'src-manual-patel', sourceType: 'manual', sourceName: 'Patel Provision Catalog', ownerId: 'ret-patel', trustLevel: 'high', lastSyncedAt: now, createdAt: now }
    );

    this.shops.push(
      { id: 'shop-gupta', retailerId: 'ret-gupta', name: 'Gupta Kirana', city: 'Bhopal', locality: 'Arera Colony', address: 'E-4/12, Arera Colony, Bhopal, MP', lat: 23.2156, lng: 77.4305, distanceKm: 0.4, isActive: true, deliveryAvailable: true, pickupAvailable: true, freeDeliveryMinOrder: 200, estimatedDeliveryMins: 15, openingHours: '07:00-22:00' },
      { id: 'shop-sharma', retailerId: 'ret-sharma', name: 'Sharma Supermart', city: 'Bhopal', locality: 'MP Nagar', address: 'Zone 2, MP Nagar, Bhopal, MP', lat: 23.2313, lng: 77.4326, distanceKm: 0.8, isActive: true, deliveryAvailable: true, pickupAvailable: true, freeDeliveryMinOrder: 300, estimatedDeliveryMins: 30, openingHours: '08:00-22:30' },
      { id: 'shop-patel', retailerId: 'ret-patel', name: 'Patel Provision Store', city: 'Bhopal', locality: 'Kolar Road', address: '14, Kolar Road, Bhopal, MP', lat: 23.1924, lng: 77.4192, distanceKm: 1.5, isActive: true, deliveryAvailable: false, pickupAvailable: true, freeDeliveryMinOrder: 0, estimatedDeliveryMins: 0, openingHours: '07:30-21:30' }
    );

    this.brands.push(
      { id: 'brand-fortune', name: 'Fortune', normalizedName: 'fortune', aliases: ['fortun', 'फॉर्च्यून'] },
      { id: 'brand-aashirvaad', name: 'Aashirvaad', normalizedName: 'aashirvaad', aliases: ['ashirwad', 'आशीर्वाद'] },
      { id: 'brand-amul', name: 'Amul', normalizedName: 'amul', aliases: ['अमूल'] },
      { id: 'brand-tata', name: 'Tata', normalizedName: 'tata', aliases: ['टाटा'] },
      { id: 'brand-indiagate', name: 'India Gate', normalizedName: 'india gate', aliases: ['indiagate', 'इंडिया गेट'] },
      { id: 'brand-mdh', name: 'MDH', normalizedName: 'mdh', aliases: ['एमडीएच'] },
      { id: 'brand-maggi', name: 'Maggi', normalizedName: 'maggi', aliases: ['मैगी'] },
      { id: 'brand-surf', name: 'Surf Excel', normalizedName: 'surf excel', aliases: ['surf', 'सर्फ एक्सेल'] }
    );

    this.categories.push(
      { id: 'cat-oil', name: 'Edible Oil', normalizedName: 'edible oil' },
      { id: 'cat-atta', name: 'Atta & Flour', normalizedName: 'atta flour' },
      { id: 'cat-dairy', name: 'Dairy', normalizedName: 'dairy' },
      { id: 'cat-rice', name: 'Rice & Pulses', normalizedName: 'rice pulses' },
      { id: 'cat-staples', name: 'Tea, Sugar & Salt', normalizedName: 'tea sugar salt' },
      { id: 'cat-spices', name: 'Spices', normalizedName: 'spices' },
      { id: 'cat-snacks', name: 'Snacks & Noodles', normalizedName: 'snacks noodles' },
      { id: 'cat-home', name: 'Home Care', normalizedName: 'home care' }
    );

    const addProduct = (id: string, canonicalName: string, categoryId: string, description: string, aliases: Array<{ alias: string; language: ProductAlias['language']; brandId?: string }>) => {
      this.products.push({ id, canonicalName, normalizedName: canonicalName.toLowerCase(), categoryId, description, isVerified: true, verificationMethod: 'catalog_audit', sourceId: 'src-pos-gupta', updatedAt: now });
      aliases.forEach((a, i) => {
        this.aliases.push({ id: `${id}-al-${i}`, productId: id, brandId: a.brandId, alias: a.alias, language: a.language, region: 'MP', normalizedAlias: a.alias.toLowerCase(), source: 'curated_seed', confidence: 0.98, embedding: this.embedder.encodeLocal(`${canonicalName} ${a.alias}`), createdAt: now });
      });
    };

    addProduct('prod-oil', 'Cooking Oil', 'cat-oil', 'Refined sunflower and mustard edible cooking oil for daily kitchen use', [
      { alias: 'Tel', language: 'hinglish' }, { alias: 'Khane ka tel', language: 'hinglish' }, { alias: 'Edible oil', language: 'en' }, { alias: 'तेल', language: 'hi' }, { alias: 'खाने का तेल', language: 'hi' }, { alias: 'Fortune oil', language: 'en', brandId: 'brand-fortune' }, { alias: 'Sarson ka tel', language: 'hinglish' },
    ]);
    addProduct('prod-atta', 'Whole Wheat Atta', 'cat-atta', 'Chakki fresh whole wheat flour for rotis and chapatis', [
      { alias: 'Atta', language: 'hinglish' }, { alias: 'Gehu ka atta', language: 'hinglish' }, { alias: 'आटा', language: 'hi' }, { alias: 'गेहूं का आटा', language: 'hi' }, { alias: 'Wheat flour', language: 'en' },
    ]);
    addProduct('prod-milk', 'Fresh Milk', 'cat-dairy', 'Pasteurized toned and full cream dairy milk', [
      { alias: 'Doodh', language: 'hinglish' }, { alias: 'दूध', language: 'hi' }, { alias: 'Milk', language: 'en' }, { alias: 'Toned milk', language: 'en' },
    ]);
    addProduct('prod-rice', 'Basmati Rice', 'cat-rice', 'Aged aromatic long-grain basmati rice', [
      { alias: 'Chawal', language: 'hinglish' }, { alias: 'चावल', language: 'hi' }, { alias: 'Basmati chawal', language: 'hinglish' }, { alias: 'Rice', language: 'en' },
    ]);
    addProduct('prod-dal', 'Toor Dal', 'cat-rice', 'Unpolished arhar / toor dal lentils', [
      { alias: 'Toor dal', language: 'hinglish' }, { alias: 'Arhar dal', language: 'hinglish' }, { alias: 'अरहर दाल', language: 'hi' }, { alias: 'तूर दाल', language: 'hi' },
    ]);
    addProduct('prod-sugar', 'Refined Sugar', 'cat-staples', 'Sulphur-free crystal white sugar', [
      { alias: 'Cheeni', language: 'hinglish' }, { alias: 'Shakkar', language: 'hinglish' }, { alias: 'चीनी', language: 'hi' }, { alias: 'शक्कर', language: 'hi' },
    ]);
    addProduct('prod-salt', 'Iodized Salt', 'cat-staples', 'Vacuum evaporated iodized cooking salt', [
      { alias: 'Namak', language: 'hinglish' }, { alias: 'नमक', language: 'hi' }, { alias: 'Tata Namak', language: 'hinglish', brandId: 'brand-tata' },
    ]);
    addProduct('prod-tea', 'Black Tea', 'cat-staples', 'Assam CTC tea leaves for chai', [
      { alias: 'Chai patti', language: 'hinglish' }, { alias: 'चाय पत्ती', language: 'hi' }, { alias: 'Tea', language: 'en' },
    ]);
    addProduct('prod-haldi', 'Turmeric Powder', 'cat-spices', 'Pure ground haldi / turmeric spice powder', [
      { alias: 'Haldi', language: 'hinglish' }, { alias: 'हल्दी', language: 'hi' }, { alias: 'Haldi powder', language: 'hinglish' },
    ]);
    addProduct('prod-noodles', 'Instant Noodles', 'cat-snacks', '2-minute masala instant noodles', [
      { alias: 'Maggi', language: 'hinglish', brandId: 'brand-maggi' }, { alias: 'मैगी', language: 'hi', brandId: 'brand-maggi' }, { alias: 'Noodles', language: 'en' },
    ]);
    addProduct('prod-detergent', 'Washing Detergent', 'cat-home', 'Quick wash detergent powder for clothes', [
      { alias: 'Kapde dhone ka powder', language: 'hinglish' }, { alias: 'Surf', language: 'hinglish', brandId: 'brand-surf' }, { alias: 'सर्फ', language: 'hi', brandId: 'brand-surf' }, { alias: 'Detergent', language: 'en' },
    ]);

    const addVariant = (id: string, productId: string, brandId: string, variantName: string, packageSize: number, unit: UnitType, barcode: string, shopsConfig: Array<{ shopId: string; price: number; inStock: boolean; qty: number | null; status: ShopInventory['verificationStatus']; updatedAt?: string }>) => {
      const brand = this.brands.find((b) => b.id === brandId)?.name ?? '';
      const product = this.products.find((p) => p.id === productId)?.canonicalName ?? '';
      this.variants.push({ id, productId, brandId, variantName, packageSize, unit, barcode, attributes: { pack: `${packageSize}${unit}` }, embedding: this.embedder.encodeLocal(`${brand} ${variantName} ${product} ${packageSize}${unit}`), embeddingModel: EMBEDDING_MODEL_NAME, embeddingVersion: EMBEDDING_MODEL_VERSION, isVerified: true });
      for (const sc of shopsConfig) {
        const ts = sc.updatedAt ?? now;
        this.inventory.push({ id: `inv-${sc.shopId}-${id}`, shopId: sc.shopId, variantId: id, inStock: sc.inStock, stockQuantity: sc.qty, sourceId: sc.shopId === 'shop-sharma' ? 'src-csv-sharma' : 'src-pos-gupta', verificationStatus: sc.status, verificationMethod: sc.status === 'verified' ? 'pos_sync' : 'csv_import', confidence: sc.status === 'verified' ? 0.98 : 0.6, lastVerifiedAt: sc.status === 'verified' ? ts : null, updatedAt: ts });
        this.prices.push({ id: `prc-${sc.shopId}-${id}`, shopId: sc.shopId, variantId: id, price: sc.price, mrp: sc.price + 10, currency: 'INR', sourceId: sc.shopId === 'shop-sharma' ? 'src-csv-sharma' : 'src-pos-gupta', verificationStatus: sc.status, verificationMethod: sc.status === 'verified' ? 'pos_sync' : 'csv_import', confidence: sc.status === 'verified' ? 0.98 : 0.6, updatedAt: ts });
      }
    };

    addVariant('var-fortune-2l', 'prod-oil', 'brand-fortune', 'Fortune Sunlite Oil', 2, 'l', '8901234001', [
      { shopId: 'shop-gupta', price: 265, inStock: true, qty: 12, status: 'verified' },
      { shopId: 'shop-sharma', price: 260, inStock: true, qty: null, status: 'unverified', updatedAt: '2026-11-20T10:00:00.000Z' },
    ]);
    addVariant('var-fortune-kachi-2l', 'prod-oil', 'brand-fortune', 'Fortune Kachi Ghani Mustard Oil', 2, 'l', '8901234002', [{ shopId: 'shop-gupta', price: 295, inStock: true, qty: 6, status: 'verified' }]);
    addVariant('var-fortune-1l', 'prod-oil', 'brand-fortune', 'Fortune Sunlite Oil', 1, 'l', '8901234003', [{ shopId: 'shop-gupta', price: 135, inStock: true, qty: 20, status: 'verified' }, { shopId: 'shop-patel', price: 132, inStock: true, qty: 8, status: 'verified' }]);
    addVariant('var-aashirvaad-5kg', 'prod-atta', 'brand-aashirvaad', 'Aashirvaad Shudh Chakki Atta', 5, 'kg', '8901234004', [{ shopId: 'shop-gupta', price: 245, inStock: true, qty: 15, status: 'verified' }, { shopId: 'shop-sharma', price: 248, inStock: true, qty: 10, status: 'verified' }]);
    addVariant('var-aashirvaad-10kg', 'prod-atta', 'brand-aashirvaad', 'Aashirvaad Shudh Chakki Atta', 10, 'kg', '8901234005', [{ shopId: 'shop-patel', price: 470, inStock: true, qty: 5, status: 'verified' }]);
    addVariant('var-amul-taaza-1l', 'prod-milk', 'brand-amul', 'Amul Taaza Toned Milk', 1, 'l', '8901234006', [{ shopId: 'shop-gupta', price: 54, inStock: true, qty: 30, status: 'verified' }]);
    addVariant('var-amul-gold-500ml', 'prod-milk', 'brand-amul', 'Amul Gold Full Cream Milk', 500, 'ml', '8901234007', [{ shopId: 'shop-gupta', price: 33, inStock: true, qty: 24, status: 'verified' }, { shopId: 'shop-sharma', price: 33, inStock: true, qty: 18, status: 'verified' }]);
    addVariant('var-indiagate-5kg', 'prod-rice', 'brand-indiagate', 'India Gate Classic Basmati Rice', 5, 'kg', '8901234008', [{ shopId: 'shop-gupta', price: 560, inStock: true, qty: 7, status: 'verified' }]);
    addVariant('var-tata-toor-1kg', 'prod-dal', 'brand-tata', 'Tata Sampann Toor Dal', 1, 'kg', '8901234009', [{ shopId: 'shop-gupta', price: 175, inStock: true, qty: 14, status: 'verified' }, { shopId: 'shop-patel', price: 170, inStock: true, qty: 9, status: 'verified' }]);
    addVariant('var-sugar-1kg', 'prod-sugar', 'brand-tata', 'Crystal Refined Sugar', 1, 'kg', '8901234010', [{ shopId: 'shop-gupta', price: 46, inStock: true, qty: 40, status: 'verified' }]);
    addVariant('var-tata-salt-1kg', 'prod-salt', 'brand-tata', 'Tata Salt Iodized', 1, 'kg', '8901234011', [{ shopId: 'shop-gupta', price: 28, inStock: true, qty: 50, status: 'verified' }, { shopId: 'shop-sharma', price: 28, inStock: true, qty: 30, status: 'verified' }]);
    addVariant('var-tata-tea-500g', 'prod-tea', 'brand-tata', 'Tata Tea Gold', 500, 'g', '8901234012', [{ shopId: 'shop-gupta', price: 270, inStock: true, qty: 11, status: 'verified' }]);
    addVariant('var-mdh-haldi-200g', 'prod-haldi', 'brand-mdh', 'MDH Haldi Powder', 200, 'g', '8901234013', [{ shopId: 'shop-gupta', price: 68, inStock: true, qty: 18, status: 'verified' }]);
    addVariant('var-maggi-280g', 'prod-noodles', 'brand-maggi', 'Maggi 2-Minute Masala Noodles 4-Pack', 280, 'g', '8901234014', [{ shopId: 'shop-gupta', price: 56, inStock: true, qty: 25, status: 'verified' }, { shopId: 'shop-sharma', price: 55, inStock: true, qty: 20, status: 'verified' }]);
    addVariant('var-surf-1kg', 'prod-detergent', 'brand-surf', 'Surf Excel Easy Wash', 1, 'kg', '8901234015', [{ shopId: 'shop-gupta', price: 138, inStock: true, qty: 16, status: 'verified' }]);
    addVariant('var-sugar-50kg', 'prod-sugar', 'brand-tata', 'Madhur Pure Refined Sugar (50kg Bag)', 50, 'kg', '8901234020', [{ shopId: 'shop-sharma', price: 2150, inStock: true, qty: 15, status: 'verified' }]);
    addVariant('var-fortune-15l', 'prod-oil', 'brand-fortune', 'Fortune Sunlite Oil Commercial Tin (15L)', 15, 'l', '8901234021', [{ shopId: 'shop-sharma', price: 1850, inStock: true, qty: 12, status: 'verified' }]);
    addVariant('var-aashirvaad-50kg', 'prod-atta', 'brand-aashirvaad', 'Aashirvaad Shudh Chakki Atta Commercial Sack (50kg)', 50, 'kg', '8901234022', [{ shopId: 'shop-sharma', price: 2100, inStock: true, qty: 10, status: 'verified' }]);
    addVariant('var-indiagate-25kg', 'prod-rice', 'brand-indiagate', 'India Gate Feast Rozzana Basmati Rice (25kg)', 25, 'kg', '8901234023', [{ shopId: 'shop-sharma', price: 1650, inStock: true, qty: 20, status: 'verified' }]);
    addVariant('var-toor-30kg', 'prod-dal', 'brand-tata', 'Tata Sampann Unpolished Toor Dal Bulk Sack (30kg)', 30, 'kg', '8901234024', [{ shopId: 'shop-sharma', price: 4200, inStock: true, qty: 8, status: 'verified' }]);

    const addKnowledgeDoc = (id: string, shopId: string | null, documentType: KnowledgeDocument['documentType'], title: string, content: string) => {
      this.knowledgeDocuments.push({ id, shopId, documentType, title, sourceType: 'shop_onboarding', sourceReference: `doc://${id}`, content, language: 'en', version: 1, verificationStatus: 'verified', createdAt: now, updatedAt: now });
      this.knowledgeChunks.push({ id: `chk-${id}-0`, documentId: id, shopId, content, chunkIndex: 0, metadata: { documentType, title, language: 'en', verificationStatus: 'verified' }, embedding: this.embedder.encodeLocal(`${title} ${content}`), createdAt: now });
    };

    addKnowledgeDoc('doc-gupta-return', 'shop-gupta', 'return_policy', 'Gupta Kirana — Returns', 'Unopened grocery items are returnable within 24 hours with the original bill. Dairy and fresh milk are exchangeable within 4 hours if spoiled.');
    addKnowledgeDoc('doc-gupta-delivery', 'shop-gupta', 'delivery_policy', 'Gupta Kirana — Delivery Policy', 'Free home delivery within 2 km on orders above ₹200. Delivery takes 15 to 20 minutes in Arera Colony.');
    addKnowledgeDoc('doc-gupta-hours', 'shop-gupta', 'opening_hours', 'Gupta Kirana — Opening Hours', 'Open daily from 7:00 AM to 10:00 PM including Sundays.');
    addKnowledgeDoc('doc-sharma-delivery', 'shop-sharma', 'delivery_policy', 'Sharma Supermart — Delivery Policy', 'Home delivery in MP Nagar within 30 minutes. Free delivery on orders above ₹300; ₹20 delivery fee below ₹300.');
    addKnowledgeDoc('doc-patel-pickup', 'shop-patel', 'pickup_policy', 'Patel Provision Store — Pickup Only', 'Patel Provision Store offers counter pickup only within 10 minutes of order confirmation. No home delivery available.');

    this.reviewQueue.push({
      id: 'rev-1', ingestionJobId: 'job-seed-1', rawName: 'Fortun Tel 2Ltr', normalizedName: 'fortun tel 2ltr',
      suggestedProductId: 'prod-oil', suggestedVariantId: 'var-fortune-2l', suggestedLabel: 'Fortune Sunlite Oil (2L)',
      confidence: 0.78, status: 'pending', brand: 'Fortune', packageSize: 2, unit: 'l', price: 264, shopId: 'shop-sharma', createdAt: now,
    });

    this.orders.push({
      id: 'ord-8412', orderCode: 'KIQ-8412', customerId: 'cust-1', shopId: 'shop-gupta', shopName: 'Gupta Kirana',
      items: [{ variantId: 'var-aashirvaad-5kg', label: 'Aashirvaad Atta 5kg', quantity: 1, unitPrice: 245, verificationSource: 'pos_sync' }],
      totalAmount: 245, status: 'delivered', createdAt: '2026-11-27T14:20:00.000Z',
    });

    // Multi-role businesses (one identity -> multiple active roles)
    this.businesses.push(
      { id: 'biz-gupta', name: 'Gupta Kirana', city: 'Bhopal', locality: 'Arera Colony', verificationStatus: 'verified', roles: ['retailer', 'inventory_manager'], linkedShopId: 'shop-gupta' },
      { id: 'biz-sharma', name: 'Sharma General Store & Wholesale', city: 'Bhopal', locality: 'MP Nagar', verificationStatus: 'verified', roles: ['retailer', 'supplier', 'delivery_provider', 'inventory_manager'], linkedShopId: 'shop-sharma' },
      { id: 'biz-agro', name: 'Bhopal Agro Wholesale Depot', city: 'Bhopal', locality: 'Karond Mandi', verificationStatus: 'verified', roles: ['supplier', 'inventory_manager'] },
      { id: 'biz-ramesh', name: 'Ramesh Electricals & AC Care', city: 'Bhopal', locality: 'Arera Colony', verificationStatus: 'verified', roles: ['service_provider'] },
      { id: 'biz-fresh-pending', name: 'Narmada Provision & Mart', city: 'Bhopal', locality: 'Shahpura', verificationStatus: 'pending', roles: ['retailer'] }
    );

    // Wholesale catalog & MOQ (separate from retail prices)
    this.wholesaleCatalog.push(
      { id: 'wh-0', supplierBusinessId: 'biz-agro', supplierName: 'Bhopal Agro Wholesale Depot', variantId: 'var-fortune-2l', variantLabel: 'Fortune Sunlite Oil (2L)', bulkPrice: 238, moq: 10, warehouseStock: 240, updatedAt: now },
      { id: 'wh-1', supplierBusinessId: 'biz-agro', supplierName: 'Bhopal Agro Wholesale Depot', variantId: 'var-sugar-50kg', variantLabel: 'Madhur Pure Sugar Commercial Bag (50kg)', bulkPrice: 1950, moq: 2, warehouseStock: 140, updatedAt: now },
      { id: 'wh-2', supplierBusinessId: 'biz-agro', supplierName: 'Bhopal Agro Wholesale Depot', variantId: 'var-fortune-15l', variantLabel: 'Fortune Sunlite Oil Commercial Tin (15L)', bulkPrice: 1680, moq: 4, warehouseStock: 85, updatedAt: now },
      { id: 'wh-3', supplierBusinessId: 'biz-agro', supplierName: 'Bhopal Agro Wholesale Depot', variantId: 'var-aashirvaad-50kg', variantLabel: 'Aashirvaad Shudh Chakki Atta Sack (50kg)', bulkPrice: 1850, moq: 3, warehouseStock: 110, updatedAt: now },
      { id: 'wh-4', supplierBusinessId: 'biz-agro', supplierName: 'Bhopal Agro Wholesale Depot', variantId: 'var-indiagate-25kg', variantLabel: 'India Gate Feast Basmati Rice Bag (25kg)', bulkPrice: 1450, moq: 5, warehouseStock: 160, updatedAt: now },
      { id: 'wh-5', supplierBusinessId: 'biz-agro', supplierName: 'Bhopal Agro Wholesale Depot', variantId: 'var-toor-30kg', variantLabel: 'Tata Sampann Toor Dal Sack (30kg)', bulkPrice: 3850, moq: 2, warehouseStock: 65, updatedAt: now },
      { id: 'wh-6', supplierBusinessId: 'biz-agro', supplierName: 'Bhopal Agro Wholesale Depot', variantId: 'var-tata-salt-1kg', variantLabel: 'Tata Salt Vacuum Evaporated Carton (50kg)', bulkPrice: 920, moq: 5, warehouseStock: 250, updatedAt: now },
      { id: 'wh-7', supplierBusinessId: 'biz-agro', supplierName: 'Bhopal Agro Wholesale Depot', variantId: 'var-tata-tea-500g', variantLabel: 'Tata Tea Gold 500g Master Carton (24 units)', bulkPrice: 5900, moq: 2, warehouseStock: 45, updatedAt: now },
      { id: 'wh-8', supplierBusinessId: 'biz-agro', supplierName: 'Bhopal Agro Wholesale Depot', variantId: 'var-maggi-280g', variantLabel: 'Maggi 2-Min Noodles Master Carton (96 units)', bulkPrice: 1220, moq: 3, warehouseStock: 90, updatedAt: now },
      { id: 'wh-9', supplierBusinessId: 'biz-sharma', supplierName: 'Sharma General Store & Wholesale', variantId: 'var-fortune-2l', variantLabel: 'Fortune Sunlite Oil (2L Pack × 12)', bulkPrice: 1440, moq: 3, warehouseStock: 60, updatedAt: now },
      { id: 'wh-10', supplierBusinessId: 'biz-sharma', supplierName: 'Sharma General Store & Wholesale', variantId: 'var-aashirvaad-5kg', variantLabel: 'Aashirvaad Atta (5kg × 6)', bulkPrice: 1320, moq: 4, warehouseStock: 75, updatedAt: now }
    );

    this.procurementRequests.push(
      {
        id: 'b2b-101', requestCode: 'B2B-101', buyerBusinessId: 'biz-gupta', buyerName: 'Gupta Kirana',
        supplierBusinessId: 'biz-agro', supplierName: 'Bhopal Agro Wholesale Depot',
        variantId: 'var-sugar-50kg', variantLabel: 'Madhur Pure Sugar Commercial Bag (50kg)', quantity: 5, unitBulkPrice: 1950,
        totalAmount: 9750, status: 'requested', createdAt: now,
      },
      {
        id: 'b2b-102', requestCode: 'B2B-102', buyerBusinessId: 'biz-sharma', buyerName: 'Sharma Supermart',
        supplierBusinessId: 'biz-agro', supplierName: 'Bhopal Agro Wholesale Depot',
        variantId: 'var-fortune-15l', variantLabel: 'Fortune Sunlite Oil Commercial Tin (15L)', quantity: 8, unitBulkPrice: 1680,
        totalAmount: 13440, status: 'requested', createdAt: now,
      },
      {
        id: 'b2b-103', requestCode: 'B2B-103', buyerBusinessId: 'biz-patel', buyerName: 'Patel Provision Store',
        supplierBusinessId: 'biz-agro', supplierName: 'Bhopal Agro Wholesale Depot',
        variantId: 'var-indiagate-25kg', variantLabel: 'India Gate Feast Basmati Rice Bag (25kg)', quantity: 6, unitBulkPrice: 1450,
        totalAmount: 8700, status: 'dispatched', createdAt: now,
      },
      {
        id: 'b2b-104', requestCode: 'B2B-104', buyerBusinessId: 'biz-gupta', buyerName: 'Gupta Kirana',
        supplierBusinessId: 'biz-agro', supplierName: 'Bhopal Agro Wholesale Depot',
        variantId: 'var-aashirvaad-50kg', variantLabel: 'Aashirvaad Shudh Chakki Atta Sack (50kg)', quantity: 10, unitBulkPrice: 1850,
        totalAmount: 18500, status: 'dispatched', createdAt: now,
      },
      {
        id: 'b2b-105', requestCode: 'B2B-105', buyerBusinessId: 'biz-sharma', buyerName: 'Sharma Supermart',
        supplierBusinessId: 'biz-agro', supplierName: 'Bhopal Agro Wholesale Depot',
        variantId: 'var-toor-30kg', variantLabel: 'Tata Sampann Toor Dal Sack (30kg)', quantity: 3, unitBulkPrice: 3850,
        totalAmount: 11550, status: 'received', createdAt: now,
      }
    );

    // Local Services (separate category & availability)
    this.serviceOfferings.push(
      { id: 'srv-elec-1', providerBusinessId: 'biz-ramesh', providerName: 'Ramesh Electricals & AC Care', category: 'electrician', title: 'Home Electrician & Wiring Repair', locality: 'Arera Colony', distanceKm: 0.6, baseVisitFee: 199, availableToday: true, verificationStatus: 'verified' },
      { id: 'srv-ac-1', providerBusinessId: 'biz-ramesh', providerName: 'Ramesh Electricals & AC Care', category: 'ac_repair', title: 'Split / Window AC Service & Gas Refill', locality: 'Arera Colony', distanceKm: 0.6, baseVisitFee: 399, availableToday: true, verificationStatus: 'verified' },
      { id: 'srv-plumb-1', providerBusinessId: 'biz-sharma', providerName: 'Bhopal QuickFix Plumbers', category: 'plumber', title: 'Pipe Leak & Tap Fitting', locality: 'MP Nagar', distanceKm: 1.1, baseVisitFee: 149, availableToday: true, verificationStatus: 'call_verified' },
      { id: 'srv-mech-1', providerBusinessId: 'biz-sharma', providerName: 'MP Nagar Auto & Two-Wheeler Care', category: 'mechanic', title: 'Two-Wheeler & Car Breakdown Service', locality: 'MP Nagar', distanceKm: 1.3, baseVisitFee: 249, availableToday: true, verificationStatus: 'verified' },
      { id: 'srv-salon-1', providerBusinessId: 'biz-gupta', providerName: 'Arera Grooming & Home Salon', category: 'salon', title: 'Home Haircut & Grooming Package', locality: 'Arera Colony', distanceKm: 0.5, baseVisitFee: 299, availableToday: true, verificationStatus: 'verified' }
    );

    // Couriers: Independent + Business Fleet + 3PL APIs (Porter / Dunzo / Shadowfax)
    this.courierPartners.push(
      { id: 'cour-1', partnerType: 'independent', providerName: 'internal', displayName: 'Vikram Patel (Independent)', vehicleType: 'bike', city: 'Bhopal', isAvailable: true, totalEarningsInr: 1240 },
      { id: 'cour-2', partnerType: 'business_fleet', providerName: 'internal', displayName: 'Sharma Store Fleet #1', vehicleType: 'e-scooter', city: 'Bhopal', isAvailable: true, totalEarningsInr: 860 },
      { id: 'cour-3', partnerType: 'third_party_api', providerName: 'porter', displayName: 'Porter 2-Wheeler Express', vehicleType: 'bike', city: 'Bhopal', isAvailable: true, totalEarningsInr: 0 },
      { id: 'cour-4', partnerType: 'third_party_api', providerName: 'shadowfax', displayName: 'Shadowfax Hyperlocal', vehicleType: 'bike', city: 'Bhopal', isAvailable: true, totalEarningsInr: 0 }
    );

    this.deliveryAssignments.push({
      id: 'del-501', assignmentCode: 'DEL-501', sourceType: 'b2c_order', sourceId: 'ord-8412',
      courierPartnerId: null, courierName: null, providerMode: 'independent',
      pickupAddress: 'Gupta Kirana, Arera Colony', dropoffAddress: 'E-5/22, Arera Colony, Bhopal',
      payoutInr: 45, status: 'open', podOtp: '4821', createdAt: now,
    });

    this.commissions.push(
      { vertical: 'b2c_retail', commissionPercent: 3.5 },
      { vertical: 'b2b_wholesale', commissionPercent: 1.5 },
      { vertical: 'local_services', commissionPercent: 8.0 },
      { vertical: 'courier_logistics', commissionPercent: 5.0 }
    );

    this.disputes.push({
      id: 'disp-1', referenceCode: 'KIQ-8412', raisedBy: 'Customer', reason: 'Damaged outer pouch reported', status: 'open', createdAt: now,
    });

    // Demo Staff Attendance records for Shopkeepers
    this.staffMembers.push(
      { id: 'st-1', shopId: 'shop-sharma', name: 'Ramesh Verma', role: 'Cashier & Billing', phone: '+91 98260 11223', shift: 'Morning (07:00 - 15:00)', checkInTime: '07:15 AM', status: 'present' },
      { id: 'st-2', shopId: 'shop-sharma', name: 'Suresh Yadav', role: 'Inventory & Stock Keeper', phone: '+91 98261 44556', shift: 'Full Day (07:30 - 19:30)', checkInTime: '07:45 AM', status: 'present' },
      { id: 'st-3', shopId: 'shop-sharma', name: 'Anita Lodhi', role: 'Customer Billing Desk', phone: '+91 98262 77889', shift: 'Morning (08:00 - 16:00)', checkInTime: '08:00 AM', status: 'present' },
      { id: 'st-4', shopId: 'shop-sharma', name: 'Rahul Sen', role: 'Local Delivery Fleet', phone: '+91 98263 99001', shift: 'Evening (14:00 - 22:00)', checkInTime: null, status: 'absent', note: 'Medical Leave' },
      { id: 'st-5', shopId: 'shop-gupta', name: 'Mohan Lal Gupta', role: 'Store Manager', phone: '+91 98265 11000', shift: 'Full Day (07:00 - 21:00)', checkInTime: '07:00 AM', status: 'present' },
      { id: 'st-6', shopId: 'shop-gupta', name: 'Vikas Sharma', role: 'Counter Assistant', phone: '+91 98265 22111', shift: 'Morning (07:30 - 15:30)', checkInTime: '07:30 AM', status: 'present' }
    );
  }

  getShopSales(shopId: string): ShopSalesSummary {
    const shop = this.shops.find((s) => s.id === shopId) ?? this.shops[0];
    const isGupta = shop?.id === 'shop-gupta';
    return {
      shopId: shop?.id ?? shopId,
      shopName: shop?.name ?? 'Kirana Store',
      date: 'Today (Live POS Sync)',
      todayRevenue: isGupta ? 21340 : 18450,
      totalOrders: isGupta ? 34 : 28,
      averageOrderValue: isGupta ? 627 : 658,
      cashTotal: isGupta ? 7100 : 6200,
      upiTotal: isGupta ? 14240 : 12250,
      growthPercent: isGupta ? 14.2 : 12.5,
      topProducts: [
        { name: 'Fortune Sunlite Oil (2L)', unitsSold: 14, revenue: 3710 },
        { name: 'Aashirvaad Shudh Chakki Atta (5kg)', unitsSold: 11, revenue: 2695 },
        { name: 'Amul Taaza Toned Milk (1L)', unitsSold: 22, revenue: 1188 },
        { name: 'Crystal Refined Sugar (1kg)', unitsSold: 18, revenue: 828 },
        { name: 'Tata Salt Iodized (1kg)', unitsSold: 20, revenue: 560 },
      ],
      recentTransactions: [
        { id: 'tx-1', time: '16:40', amount: 510, items: 'Fortune Oil 2L, Tata Salt 1kg', mode: 'UPI', customer: 'Pooja Sharma' },
        { id: 'tx-2', time: '16:15', amount: 245, items: 'Aashirvaad Atta 5kg', mode: 'Cash', customer: 'Deepak Patel' },
        { id: 'tx-3', time: '15:50', amount: 840, items: 'Fortune Oil 2L x2, Amul Milk 1L x2', mode: 'UPI', customer: 'Rajesh Meena' },
        { id: 'tx-4', time: '15:10', amount: 310, items: 'Tata Tea 500g, Maggi 4-Pack', mode: 'UPI', customer: 'Ankit Tiwari' },
        { id: 'tx-5', time: '14:30', amount: 138, items: 'Surf Excel 1kg', mode: 'Cash', customer: 'Sunita Jain' },
      ],
    };
  }

  getShopStaff(shopId: string): { shopId: string; shopName: string; totalStaff: number; presentCount: number; absentCount: number; attendancePercent: number; staff: StaffMember[] } {
    const shop = this.shops.find((s) => s.id === shopId) ?? this.shops[0];
    const staff = this.staffMembers.filter((st) => st.shopId === shop?.id);
    const presentCount = staff.filter((s) => s.status === 'present').length;
    const absentCount = staff.filter((s) => s.status === 'absent').length;
    const totalStaff = staff.length;
    const attendancePercent = totalStaff > 0 ? Math.round((presentCount / totalStaff) * 100) : 100;
    return {
      shopId: shop?.id ?? shopId,
      shopName: shop?.name ?? 'Kirana Store',
      totalStaff,
      presentCount,
      absentCount,
      attendancePercent,
      staff,
    };
  }

  getShopReport(shopId: string): ShopDailyReport {
    const sales = this.getShopSales(shopId);
    const staff = this.getShopStaff(shopId);
    return {
      shopId: sales.shopId,
      shopName: sales.shopName,
      date: 'Today, 30 Nov 2026',
      todayRevenue: sales.todayRevenue,
      revenueGrowthPercent: sales.growthPercent,
      totalOrders: sales.totalOrders,
      footfallCount: Math.round(sales.totalOrders * 2.2),
      cashTotal: sales.cashTotal,
      upiTotal: sales.upiTotal,
      staffPresent: staff.presentCount,
      totalStaff: staff.totalStaff,
      attendancePercent: staff.attendancePercent,
      lowStockCount: 2,
      topSeller: 'Fortune Sunlite Oil (2L)',
      satisfactionRating: 4.8,
    };
  }

  addShopProduct(shopId: string, item: {
    brandName: string;
    productName: string;
    variantName: string;
    packageSize: number;
    unit: UnitType;
    price: number;
    mrp?: number;
    stockQuantity?: number;
  }) {
    const now = new Date().toISOString();
    let brand = this.brands.find((b) => b.normalizedName === item.brandName.toLowerCase());
    if (!brand) {
      brand = {
        id: `brand-${item.brandName.toLowerCase().replace(/\s+/g, '-')}-${Date.now().toString().slice(-4)}`,
        name: item.brandName,
        normalizedName: item.brandName.toLowerCase(),
        aliases: [item.brandName.toLowerCase()],
      };
      this.brands.push(brand);
    }

    let product = this.products.find((p) => p.normalizedName === item.productName.toLowerCase());
    if (!product) {
      product = {
        id: `prod-${item.productName.toLowerCase().replace(/\s+/g, '-')}-${Date.now().toString().slice(-4)}`,
        canonicalName: item.productName,
        normalizedName: item.productName.toLowerCase(),
        categoryId: 'cat-staples',
        description: `${item.productName} by ${item.brandName}`,
        isVerified: true,
        verificationMethod: 'manual_catalog_entry',
        sourceId: 'src-pos-gupta',
        updatedAt: now,
      };
      this.products.push(product);
      this.aliases.push({
        id: `${product.id}-al-0`,
        productId: product.id,
        brandId: brand.id,
        alias: item.variantName,
        language: 'en',
        region: 'MP',
        normalizedAlias: item.variantName.toLowerCase(),
        source: 'catalog_add',
        confidence: 0.99,
        embedding: this.embedder.encodeLocal(`${product.canonicalName} ${item.variantName}`),
        createdAt: now,
      });
    }

    const variantId = `var-${Date.now().toString().slice(-6)}`;
    const variant: ProductVariant = {
      id: variantId,
      productId: product.id,
      brandId: brand.id,
      variantName: item.variantName,
      packageSize: item.packageSize,
      unit: item.unit,
      barcode: `890${Math.floor(1000000 + Math.random() * 9000000)}`,
      attributes: { pack: `${item.packageSize}${item.unit}` },
      embedding: this.embedder.encodeLocal(`${brand.name} ${item.variantName} ${product.canonicalName} ${item.packageSize}${item.unit}`),
      embeddingModel: EMBEDDING_MODEL_NAME,
      embeddingVersion: EMBEDDING_MODEL_VERSION,
      isVerified: true,
    };
    this.variants.push(variant);

    const price = Number(item.price);
    const mrp = Number(item.mrp ?? price + Math.round(price * 0.1));
    const qty = Number(item.stockQuantity ?? 25);

    this.prices.push({
      id: `prc-${shopId}-${variantId}`,
      shopId,
      variantId,
      price,
      mrp,
      currency: 'INR',
      sourceId: 'src-pos-gupta',
      verificationStatus: 'verified',
      verificationMethod: 'pos_sync',
      confidence: 0.99,
      updatedAt: now,
    });

    this.inventory.push({
      id: `inv-${shopId}-${variantId}`,
      shopId,
      variantId,
      inStock: qty > 0,
      stockQuantity: qty,
      sourceId: 'src-pos-gupta',
      verificationStatus: 'verified',
      verificationMethod: 'pos_sync',
      confidence: 0.99,
      lastVerifiedAt: now,
      updatedAt: now,
    });

    return { product, variant, price, stockQuantity: qty };
  }

  registerRetailShop(input: {
    retailerName: string;
    shopName: string;
    locality: string;
    address?: string;
    lat: number;
    lng: number;
    phoneNumber?: string;
  }): Shop {
    const shopId = `shop-${Date.now().toString().slice(-6)}`;
    const retId = `ret-${Date.now().toString().slice(-6)}`;
    const shop: Shop = {
      id: shopId,
      retailerId: retId,
      name: input.shopName || `${input.retailerName}'s Store`,
      city: 'Bhopal',
      locality: input.locality || 'Arera Colony',
      address: input.address || `${input.locality || 'Arera Colony'}, Bhopal, MP`,
      lat: Number(input.lat) || 23.2156,
      lng: Number(input.lng) || 77.4305,
      distanceKm: 0.5,
      isActive: true,
      deliveryAvailable: true,
      pickupAvailable: true,
      freeDeliveryMinOrder: 200,
      estimatedDeliveryMins: 20,
      openingHours: '08:00-22:00',
    };
    this.shops.unshift(shop);
    this.businesses.unshift({
      id: `biz-${Date.now().toString().slice(-6)}`,
      name: shop.name,
      city: 'Bhopal',
      locality: shop.locality,
      verificationStatus: 'verified',
      roles: ['retailer', 'inventory_manager'],
      linkedShopId: shopId,
    });
    return shop;
  }

  registerCourier(input: {
    name: string;
    vehicleType?: 'bike' | 'e-scooter' | 'van';
    city?: string;
    lat?: number;
    lng?: number;
  }): CourierPartner {
    const courier: CourierPartner = {
      id: `cour-${Date.now().toString().slice(-6)}`,
      partnerType: 'independent',
      providerName: 'internal',
      displayName: `${input.name} (Active Rider)`,
      vehicleType: input.vehicleType || 'bike',
      city: input.city || 'Bhopal',
      isAvailable: true,
      totalEarningsInr: 0,
    };
    this.courierPartners.unshift(courier);
    return courier;
  }

  registerService(input: {
    providerName: string;
    category: 'electrician' | 'plumber' | 'mechanic' | 'salon' | 'ac_repair' | 'cleaning';
    title?: string;
    locality?: string;
    baseVisitFee?: number;
    lat?: number;
    lng?: number;
  }): ServiceOffering {
    const srv: ServiceOffering = {
      id: `srv-${Date.now().toString().slice(-6)}`,
      providerBusinessId: `biz-${Date.now().toString().slice(-6)}`,
      providerName: input.providerName,
      category: input.category,
      title: input.title || `${input.providerName} - ${input.category.replace('_', ' ').toUpperCase()} Services`,
      locality: input.locality || 'Bhopal',
      distanceKm: 0.5,
      baseVisitFee: input.baseVisitFee || 199,
      availableToday: true,
      verificationStatus: 'verified',
    };
    this.serviceOfferings.unshift(srv);
    return srv;
  }
}
