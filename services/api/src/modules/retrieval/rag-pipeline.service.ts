import type { CommerceStore } from '../../db/store.ts';
import type { ServiceOffering, Shop, VerificationStatus } from '../../types/domain.ts';
import type { ProductMatch, RetrievedKnowledge } from './commerce-retrieval.interface.ts';
import { CommerceRetrievalServiceImpl } from './commerce-retrieval.service.ts';
import { GeminiService } from './gemini.service.ts';
import { haversineDistanceKm, type GeoPoint } from './geo.ts';
import { GroqService } from './groq.service.ts';
import { QueryUnderstandingService, type StructuredQuery } from './query-understanding.service.ts';

export interface UiActionTrigger {
  type:
    | 'OPEN_HOME_SHOP'
    | 'OPEN_PRODUCT_RESULTS'
    | 'OPEN_NEARBY_SHOPS'
    | 'OPEN_SERVICES_TAB'
    | 'OPEN_CART_TAB'
    | 'PREVIEW_ADD_TO_CART'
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

export interface RagResponse {
  structuredQuery: StructuredQuery;
  retrievedContent: string;
  sourceDocumentIds: string[];
  shopIds: string[];
  relevanceScores: number[];
  verificationStatus: VerificationStatus | 'mixed';
  lastUpdatedTimestamp: string;
  products: ProductMatch[];
  knowledge: RetrievedKnowledge[];
  nearbyShops: Shop[];
  services: ServiceOffering[];
  uiAction: UiActionTrigger;
  answer: string;
  needsClarification: boolean;
  needsCallVerification: boolean;
  grounded: boolean;
}

export class RagPipelineService {
  private readonly queryUnderstanding = new QueryUnderstandingService();
  private readonly groq = new GroqService();
  private readonly gemini = new GeminiService();

  async run(
    store: CommerceStore,
    rawInput: string,
    shopId?: string,
    userLocation?: GeoPoint
  ): Promise<RagResponse> {
    const retrieval = new CommerceRetrievalServiceImpl(store);
    const addToCartCommand = /\b(add|put|include)\b.*\b(cart|basket)\b|\b(cart|basket)\b.*\b(add|put|include)\b|कार्ट में.*(डाल|जोड़)|cart mein.*add/i.test(rawInput);
    const hindiCartMatch = rawInput.match(/(?:cart|कार्ट)\s+(?:mein|में)\s+(.+?)\s+(?:add|daal(?:o)?|dalo|jod(?:o)?|डालो|डाल|जोड़ो)/i);
    const searchInput = hindiCartMatch?.[1]?.trim() || (addToCartCommand
      ? rawInput.replace(/^(?:please\s+)?(?:add|put|include)\s+/i, '').replace(/\s+(?:to|in)\s+(?:my\s+)?(?:cart|basket)\b.*$/i, '').trim()
      : rawInput);
    const structured = this.queryUnderstanding.extract(searchInput || rawInput);
    const lower = rawInput.toLowerCase();
    const wantsBestDeal = /\b(best deal|best price|lowest price|cheapest|value for money|sasta|sabse sasta|kam daam|सबसे सस्ता|कम दाम|अच्छा सौदा)\b/i.test(rawInput);

    // Enrich natural-language queries via Groq (primary fast LLM) or Gemini fallback
    if (!structured.canonicalProductHint && !structured.brand) {
      const llmParsed = this.groq.isConfigured()
        ? await this.groq.extractStructuredQuery(searchInput || rawInput)
        : this.gemini.isConfigured()
          ? await this.gemini.extractStructuredQuery(searchInput || rawInput)
          : null;
      if (llmParsed) {
        if (llmParsed.brand) structured.brand = llmParsed.brand;
        if (llmParsed.packageSize) structured.packageSize = llmParsed.packageSize;
        if (llmParsed.unit) structured.unit = llmParsed.unit;
        if (llmParsed.canonicalProductHint) structured.canonicalProductHint = llmParsed.canonicalProductHint;
        if (llmParsed.intent) structured.intent = llmParsed.intent;
      }
    }

    let products: ProductMatch[] = [];
    let knowledge: RetrievedKnowledge[] = [];
    let nearbyShops: Shop[] = [];
    let services: ServiceOffering[] = [];

    // Backend-driven navigation & workflow triggers for all sections & buttons
    if (/\b(profile|account|login|sign\s*in|register|auth)\b/i.test(lower)) {
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
        verificationStatus: 'verified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'OPEN_PROFILE_SHEET', targetRole: 'customer' },
        answer: 'Opening your profile and account.',
        needsClarification: false, needsCallVerification: false, grounded: true,
      };
    }
    if (/\b(language|translate|bhasha|hindi|marathi|tamil|telugu|bengali|gujarati)\b/i.test(lower) && /\b(change|open|switch|select|badlo)\b/i.test(lower)) {
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
        verificationStatus: 'verified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'OPEN_LANGUAGE_SHEET', targetRole: 'customer' },
        answer: 'Opening language translator.',
        needsClarification: false, needsCallVerification: false, grounded: true,
      };
    }
    if ((/\b(open|go to|show|view)\b/i.test(lower) && /\b(home|shop|main)\b/i.test(lower) && !/\b(nearby|dashboard|retailer|shopkeeper|store|report|sales|staff|attendance|catalog|inventory)\b/i.test(lower) && !/\bmy shop\b/i.test(lower)) || /^(घर|होम)( खोलो| दिखाओ)?$/i.test(rawInput.trim())) {
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
        verificationStatus: 'verified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'OPEN_HOME_SHOP', targetRole: 'customer', targetTab: 'shop' },
        answer: 'Opening home shop feed.',
        needsClarification: false, needsCallVerification: false, grounded: true,
      };
    }
    if (/\b(open|go to|show|view)\b/i.test(lower) && /\b(admin|moderation)\b/i.test(lower)) {
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
        verificationStatus: 'verified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'OPEN_ADMIN_TAB', targetRole: 'admin' },
        answer: 'Opening Admin operations.',
        needsClarification: false, needsCallVerification: false, grounded: true,
      };
    }

    const inventoryCommand = /\b(inventory|stock|stock levels|low stock|low inventory)\b|इन्वेंटरी|स्टॉक|माल/i.test(rawInput);
    const inventoryNavigation = /\b(open|go to|show|view|check|see|list|display|my|which|what|how much|kitna|kitne)\b|खोलो|खोलिए|दिखाओ|दिखाइए|देखो|देखिए|dikhao|dikha do|kholo|khol do|mera|meri|mere/i.test(rawInput);
    const wantsLowStock = /\b(low stock|low inventory|out of stock)\b|कम स्टॉक|स्टॉक कम|stock kam/i.test(rawInput);
    if (inventoryCommand && (inventoryNavigation || wantsLowStock)) {
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
        verificationStatus: 'verified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'OPEN_INVENTORY_TAB', targetRole: 'retailer', filterQuery: wantsLowStock ? 'low-stock' : 'all' },
        answer: wantsLowStock ? 'Opening your inventory and highlighting low-stock items.' : 'Opening your inventory.',
        needsClarification: false, needsCallVerification: false, grounded: true,
      };
    }

    const isSalesQuery = (/\b(sale|sales|revenue|earnings|how much sold|collection|turnover)\b/i.test(lower) && !/\b(for sale|on sale)\b/i.test(lower)) || /\b(bikri|kamai|aaj ka dhandha|aaj ki bikri|aaj ki kamai|kitna bika)\b/i.test(lower) || /बिक्री|कमाई/i.test(rawInput);
    if (isSalesQuery) {
      const sales = store.getShopSales(shopId ?? 'shop-sharma');
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [sales.shopId], relevanceScores: [],
        verificationStatus: 'verified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'OPEN_RETAILER_SALES', targetRole: 'retailer' },
        answer: `Today's sales at ${sales.shopName}: ₹${sales.todayRevenue.toLocaleString('en-IN')} across ${sales.totalOrders} orders. UPI: ₹${sales.upiTotal.toLocaleString('en-IN')}, Cash: ₹${sales.cashTotal.toLocaleString('en-IN')}. Top seller: ${sales.topProducts[0]?.name ?? 'Edible Oil'}.`,
        needsClarification: false, needsCallVerification: false, grounded: true,
      };
    }

    const isStaffQuery = /\b(staff|attendance|employee|employees|worker|workers|staff report|roster)\b/i.test(lower) || /\b(haziri|karmchari|staff kitne hai|kaun kaun aaya)\b/i.test(lower) || /हाजिरी|कर्मचारी|स्टाफ/i.test(rawInput);
    if (isStaffQuery) {
      const staffInfo = store.getShopStaff(shopId ?? 'shop-sharma');
      const presentNames = staffInfo.staff.filter((s) => s.status === 'present').map((s) => s.name).join(', ');
      const absentNames = staffInfo.staff.filter((s) => s.status === 'absent').map((s) => s.name).join(', ');
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [staffInfo.shopId], relevanceScores: [],
        verificationStatus: 'verified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'OPEN_RETAILER_STAFF', targetRole: 'retailer' },
        answer: `Staff attendance: ${staffInfo.presentCount} of ${staffInfo.totalStaff} present (${staffInfo.attendancePercent}%). Present: ${presentNames}.${absentNames ? ` On leave: ${absentNames}.` : ''}`,
        needsClarification: false, needsCallVerification: false, grounded: true,
      };
    }

    const isReportQuery = (/\b(overall|daily|store|shop)\b/i.test(lower) && /\b(report|summary|performance|status|health)\b/i.test(lower)) || /\b(shop report|dukan ki report|overall report|aaj ki report)\b/i.test(lower) || /दुकान की रिपोर्ट|ओवरऑल रिपोर्ट/i.test(rawInput);
    if (isReportQuery) {
      const report = store.getShopReport(shopId ?? 'shop-sharma');
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [report.shopId], relevanceScores: [],
        verificationStatus: 'verified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'OPEN_RETAILER_REPORT', targetRole: 'retailer' },
        answer: `Overall Shop Report for ${report.shopName}: Today's revenue is ₹${report.todayRevenue.toLocaleString('en-IN')} (+${report.revenueGrowthPercent}%), ${report.totalOrders} orders completed with ~${report.footfallCount} footfall. Staff: ${report.staffPresent}/${report.totalStaff} present. ${report.lowStockCount} items low in stock.`,
        needsClarification: false, needsCallVerification: false, grounded: true,
      };
    }

    const isCatalogAddQuery = (/\b(add|create|new|insert|update)\b/i.test(lower) && /\b(product|item|catalog|price|pricing)\b/i.test(lower) && !addToCartCommand) || /\b(naya product|catalog me daalo|rate badlo)\b/i.test(lower) || /नया प्रोडक्ट|कैटलॉग/i.test(rawInput);
    if (isCatalogAddQuery) {
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
        verificationStatus: 'verified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'OPEN_RETAILER_CATALOG', targetRole: 'retailer' },
        answer: 'Opening store catalog manager. You can add new products, set selling prices, and update inventory stock.',
        needsClarification: false, needsCallVerification: false, grounded: true,
      };
    }
    if (wantsBestDeal && !structured.canonicalProductHint) {
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
        verificationStatus: 'unverified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'ANSWER_ONLY', targetRole: 'customer', targetTab: 'shop' },
        answer: 'Which product should I compare for you? For example, say “Find the best deal for rice” or “Cheapest Fortune oil near me.”',
        needsClarification: true, needsCallVerification: false, grounded: true,
      };
    }
    const serviceMatch = lower.match(/\b(electrician|plumber|ac repair|ac_repair|mechanic|salon|service|services)\b/i);
    if (serviceMatch) {
      const rawCat = serviceMatch[1].toLowerCase().replace(' ', '_');
      const cat = rawCat === 'service' || rawCat === 'services' ? '' : rawCat;
      services = cat
        ? store.serviceOfferings.filter(
            (s) => s.category.includes(cat) || s.title.toLowerCase().includes(serviceMatch[1].toLowerCase())
          )
        : store.serviceOfferings;
      const topSrv = services[0];
      return {
        structuredQuery: structured,
        retrievedContent: services.map((s) => `${s.title} by ${s.providerName} (₹${s.baseVisitFee})`).join('\n'),
        sourceDocumentIds: [],
        shopIds: [],
        relevanceScores: [],
        verificationStatus: 'verified',
        lastUpdatedTimestamp: new Date().toISOString(),
        products: [],
        knowledge: [],
        nearbyShops: [],
        services,
        uiAction: { type: 'OPEN_SERVICES_TAB', targetRole: 'services', filterQuery: cat },
        answer: topSrv
          ? `Found ${services.length} verified ${cat || 'local'} service(s) available today. Top match: ${topSrv.title} by ${topSrv.providerName} (₹${topSrv.baseVisitFee}).`
          : `Opening local services.`,
        needsClarification: false,
        needsCallVerification: false,
        grounded: true,
      };
    }

    if (!addToCartCommand && /\b(cart|basket)\b.*\b(open|show|view|check|my|kholo|khol|dikhao|dikha)\b|\b(open|show|view|check|my|kholo|khol|dikhao|dikha)\b.*\b(cart|basket)\b|कार्ट|टोकरी/i.test(rawInput)) {
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
        verificationStatus: 'verified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'OPEN_CART_TAB', targetRole: 'customer', targetTab: 'cart' },
        answer: 'Opening your basket.',
        needsClarification: false, needsCallVerification: false, grounded: true,
      };
    }
    if (/\b(incoming|pending|new customer)\b/i.test(lower) && /\b(order|orders)\b/i.test(lower) || /नए ऑर्डर|आने वाले ऑर्डर/i.test(rawInput)) {
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
        verificationStatus: 'verified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'OPEN_RETAILER_TAB', targetRole: 'retailer' },
        answer: 'Opening your retailer workspace to review incoming orders.',
        needsClarification: false, needsCallVerification: false, grounded: true,
      };
    }
    if ((/\b(order|orders|booking|bookings)\b/i.test(lower) && /\b(track|my|show|open|view|check|recent|last|kholo|khol|dikhao|dikha)\b/i.test(lower)) || /ऑर्डर|आर्डर|बुकिंग/i.test(rawInput)) {
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
        verificationStatus: 'verified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'OPEN_ORDERS_TAB', targetRole: 'customer', targetTab: 'orders' },
        answer: 'Opening your orders and service bookings.',
        needsClarification: false, needsCallVerification: false, grounded: true,
      };
    }
    if ((/\b(retailer|my store|shopkeeper|my shop|store dashboard|my dashboard)\b/i.test(lower) && /\b(open|go to|show|view)\b/i.test(lower)) || (/\b(open|go to|show|view)\b.*\b(dukaan|dukan|दुकान)\b/i.test(lower) && /\b(dashboard|workspace|store|shop)\b/i.test(lower))) {
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
        verificationStatus: 'verified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'OPEN_RETAILER_TAB', targetRole: 'retailer' },
        answer: 'Opening Retailer workspace.',
        needsClarification: false, needsCallVerification: false, grounded: true,
      };
    }
    if ((/\b(wholesale|supplier|bulk supply)\b/i.test(lower) && /\b(open|go to|show|view|bulk)\b/i.test(lower)) || (/थोक|सप्लायर/i.test(rawInput) && /खोलो|दिखाओ|देखो/i.test(rawInput))) {
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
        verificationStatus: 'verified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'OPEN_SUPPLIER_TAB', targetRole: 'supplier' },
        answer: 'Opening Wholesale Supplier workspace.',
        needsClarification: false, needsCallVerification: false, grounded: true,
      };
    }
    if ((/\b(courier|delivery jobs|delivery partner)\b/i.test(lower) && /\b(open|go to|show|view)\b/i.test(lower)) || (/डिलीवरी पार्टनर|कूरियर/i.test(rawInput) && /खोलो|दिखाओ|देखो/i.test(rawInput))) {
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
        verificationStatus: 'verified', lastUpdatedTimestamp: new Date().toISOString(),
        products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'OPEN_COURIER_TAB', targetRole: 'courier' },
        answer: 'Opening Courier & Logistics workspace.',
        needsClarification: false, needsCallVerification: false, grounded: true,
      };
    }

    if (structured.intent === 'shop_list') {
      nearbyShops = [...store.shops]
        .filter((s) => s.isActive)
        .map((s) => ({
          ...s,
          distanceKm: userLocation ? haversineDistanceKm(userLocation, { lat: s.lat, lng: s.lng }) : s.distanceKm,
        }))
        .sort((a, b) => a.distanceKm - b.distanceKm);
    } else if (structured.intent === 'knowledge_search') {
      knowledge = await retrieval.searchKnowledge({ rawQuery: rawInput, shopId, limit: 5 });
    } else if (structured.intent === 'hybrid_product_and_policy') {
      [products, knowledge] = await Promise.all([
        retrieval.searchProducts({ rawQuery: searchInput || rawInput, shopId, userLat: userLocation?.lat, userLng: userLocation?.lng, limit: 8 }),
        retrieval.searchKnowledge({ rawQuery: rawInput, shopId, limit: 4 }),
      ]);
    } else {
      products = await retrieval.searchProducts({ rawQuery: searchInput || rawInput, shopId, userLat: userLocation?.lat, userLng: userLocation?.lng, limit: 8 });
    }

    if (addToCartCommand) {
      const purchasable = products.find((item) =>
        item.inStock &&
        item.price !== null &&
        (item.verificationStatus === 'verified' || item.verificationStatus === 'call_verified')
      );
      if (!purchasable) {
        return {
          structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
          verificationStatus: 'unverified', lastUpdatedTimestamp: new Date().toISOString(),
          products, knowledge, nearbyShops, services,
          uiAction: { type: 'ANSWER_ONLY', targetRole: 'customer', targetTab: 'shop' },
          answer: 'I could not find an in-stock, verified offer for that product, so I have not added anything to your cart. Try another product or shop.',
          needsClarification: true, needsCallVerification: false, grounded: true,
        };
      }
      products = [purchasable];
    }

    if (wantsBestDeal && products.length > 1) {
      const unitPrice = (item: ProductMatch) => {
        if (item.price === null) return Number.POSITIVE_INFINITY;
        const packUnits = item.unit === 'g' || item.unit === 'ml' ? item.packageSize / 1000 : item.packageSize;
        return item.price / Math.max(packUnits || 1, 0.001);
      };
      const reliable = (item: ProductMatch) => item.inStock && item.price !== null && (item.verificationStatus === 'verified' || item.verificationStatus === 'call_verified');
      products = [...products].sort((a, b) => Number(reliable(b)) - Number(reliable(a)) || unitPrice(a) - unitPrice(b));
    }
    const sourceDocumentIds = knowledge.map((k) => k.documentId);
    const shopIds = Array.from(new Set([...products.map((p) => p.shopId), ...knowledge.map((k) => k.shopId).filter((id): id is string => Boolean(id))]));
    const relevanceScores = [...products.map((p) => p.rrfScore), ...knowledge.map((k) => k.relevanceScore)];
    const statuses = new Set<VerificationStatus>([...products.map((p) => p.verificationStatus), ...knowledge.map((k) => k.verificationStatus)]);
    const verificationStatus: RagResponse['verificationStatus'] = statuses.size === 1 ? Array.from(statuses)[0] : statuses.size > 1 ? 'mixed' : 'unverified';
    const timestamps = [...products.map((p) => p.lastUpdatedAt), ...knowledge.map((k) => k.lastUpdatedAt)].sort();
    const lastUpdatedTimestamp = timestamps[timestamps.length - 1] ?? new Date().toISOString();

    const contextBlocks: string[] = [
      ...products.slice(0, 5).map((p) => `[PRODUCT] ${p.variantName} (${p.packageSize}${p.unit}) at ${p.shopName} — ₹${p.price ?? 'N/A'}, stock=${p.inStock ? 'in_stock' : 'out_of_stock'}, status=${p.verificationStatus}`),
      ...knowledge.slice(0, 4).map((k) => `[DOC:${k.documentId}] ${k.title}: ${k.content} (status=${k.verificationStatus})`),
    ];

    if (products.length === 0 && knowledge.length === 0 && nearbyShops.length === 0) {
      return {
        structuredQuery: structured, retrievedContent: '', sourceDocumentIds: [], shopIds: [], relevanceScores: [],
        verificationStatus: 'unverified', lastUpdatedTimestamp, products: [], knowledge: [], nearbyShops: [], services: [],
        uiAction: { type: 'ANSWER_ONLY', targetRole: 'customer', targetTab: 'shop', scrollToFeed: true },
        answer: 'I could not find a verified matching product or shop policy for your request. Could you clarify the brand, pack size, or shop name?',
        needsClarification: true, needsCallVerification: false, grounded: true,
      };
    }

    const answerParts: string[] = [];
    if (nearbyShops.length > 0 && products.length === 0) {
      const topShop = nearbyShops[0];
      answerParts.push(
        `Found ${nearbyShops.length} nearby shops. Closest is ${topShop.name} (${topShop.distanceKm} km, ${topShop.locality}).`
      );
    }
    if (products.length > 0) {
      const top = products[0];
      const qtyNote =
        top.requestedQuantity && top.requestedQuantity > 1
          ? `${top.requestedQuantity} × ${top.packageSize}${top.unit} = ₹${top.estimatedTotal ?? top.price}`
          : `${top.packageSize}${top.unit} for ₹${top.price ?? 'N/A'}`;
      const offerLabel = wantsBestDeal ? 'Best available deal' : 'Best vendor';
      answerParts.push(
        `${offerLabel}: ${top.shopName} (${top.distanceKm} km) has ${top.variantName} — ${qtyNote} (${top.verificationStatus}).`
      );
    }
    if (knowledge.length > 0) answerParts.push(`${knowledge[0].title}: ${knowledge[0].content}`);

    const fallbackAnswer = answerParts.join(' ');
    const finalAnswer = this.groq.isConfigured()
      ? await this.groq.synthesizeGroundedAnswer(rawInput, contextBlocks.join('\n'), fallbackAnswer)
      : this.gemini.isConfigured()
        ? await this.gemini.synthesizeGroundedAnswer(rawInput, contextBlocks.join('\n'), fallbackAnswer)
        : fallbackAnswer;

    const uiAction: UiActionTrigger =
      addToCartCommand && products.length > 0
        ? { type: 'PREVIEW_ADD_TO_CART', targetRole: 'customer', targetTab: 'cart' }
        : products.length > 0
          ? { type: 'OPEN_PRODUCT_RESULTS', targetRole: 'customer', targetTab: 'shop', scrollToFeed: true }
        : nearbyShops.length > 0
          ? { type: 'OPEN_NEARBY_SHOPS', targetRole: 'customer', targetTab: 'shop', scrollToFeed: true }
          : { type: 'ANSWER_ONLY', targetRole: 'customer', targetTab: 'shop', scrollToFeed: true };

    return {
      structuredQuery: structured, retrievedContent: contextBlocks.join('\n'), sourceDocumentIds, shopIds, relevanceScores,
      verificationStatus, lastUpdatedTimestamp, products, knowledge, nearbyShops, services, uiAction,
      answer: addToCartCommand && products[0]
        ? 'I found ' + products[0].variantName + ' (' + products[0].packageSize + products[0].unit + ') at ' + products[0].shopName + ' for ₹' + products[0].price + '. Review the item and confirm before I add it to your cart.'
        : finalAnswer,
      needsClarification: false, needsCallVerification: false, grounded: true,
    };
  }
}
