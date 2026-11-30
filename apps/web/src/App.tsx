import { useEffect, useState } from 'react';
import { BottomNav } from './components/layout/BottomNav';
import { Header } from './components/layout/Header';
import { RoleSwitcher } from './components/layout/RoleSwitcher';
import { Badge } from './components/ui/Badge';
import { LanguageSheet } from './components/ui/LanguageSheet';
import { AuthSheet } from './features/auth/AuthSheet';
import { getStrings, type AppLanguage } from './lib/i18n';
import { AdminView } from './features/admin/AdminView';
import { CourierView } from './features/courier/CourierView';
import { CartView } from './features/customer/CartView';
import { OrdersView } from './features/customer/OrdersView';
import { ShopView } from './features/customer/ShopView';
import { VoiceSheet } from './features/customer/VoiceSheet';
import { RetailerView, type RetailerTab } from './features/retailer/RetailerView';
import { ServicesView } from './features/services/ServicesView';
import { SupplierView } from './features/supplier/SupplierView';
import { apiFetch, getStoredToken, setStoredToken } from './lib/api';
import type {
  AuthUser,
  CartItem,
  CustomerTab,
  NearbyShop,
  OrderRecord,
  ProductMatch,
  RetrievedKnowledge,
  RoleMode,
  SearchResponse,
  ServiceBooking,
  ShopBasketComparison,
} from './types/api';

export function App() {
  const [role, setRole] = useState<RoleMode>('customer');
  const [customerTab, setCustomerTab] = useState<CustomerTab>('shop');
  const [lang, setLang] = useState<AppLanguage>('en');
  const [langOpen, setLangOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [retailerInventoryFilter, setRetailerInventoryFilter] = useState<'all' | 'low-stock'>('all');
  const [retailerSection, setRetailerSection] = useState<RetailerTab>('overview');
  const [cartNotice, setCartNotice] = useState<string | null>(null);

  const strings = getStrings(lang);

  const [query, setQuery] = useState('2L Fortune oil');
  const [products, setProducts] = useState<ProductMatch[]>([]);
  const [knowledge, setKnowledge] = useState<RetrievedKnowledge[]>([]);
  const [nearbyShops, setNearbyShops] = useState<NearbyShop[]>([]);
  const [monthlyBaskets, setMonthlyBaskets] = useState<ShopBasketComparison[] | null>(null);
  const [answer, setAnswer] = useState('');
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [pendingVoiceProduct, setPendingVoiceProduct] = useState<ProductMatch | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [serviceQuery, setServiceQuery] = useState('');

  const isAdmin = user?.role === 'admin' || new URLSearchParams(window.location.search).get('admin') === '1';

  function requestUserGps() {
    if (!('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: Number(pos.coords.latitude.toFixed(6)), lng: Number(pos.coords.longitude.toFixed(6)) };
        setUserLocation(coords);
        void runSearch(query, undefined, coords);
      },
      () => undefined,
      { enableHighAccuracy: true, timeout: 6000 }
    );
  }

  async function runSearch(q: string, shopId?: string, locOverride?: { lat: number; lng: number }) {
    const loc = locOverride ?? userLocation;
    const qs = [
      shopId ? `shopId=${encodeURIComponent(shopId)}` : '',
      loc ? `lat=${loc.lat}&lng=${loc.lng}` : '',
    ]
      .filter(Boolean)
      .join('&');
    const res = await apiFetch<SearchResponse>(`/api/search?q=${encodeURIComponent(q)}${qs ? `&${qs}` : ''}`);
    setProducts(res.products);
    setKnowledge(res.knowledge);
    setNearbyShops(res.nearbyShops ?? []);
    if (res.monthlyBaskets) {
      setMonthlyBaskets(res.monthlyBaskets);
    }
    setAnswer(res.answer);
    applyBackendUiTrigger(res);
    if (q !== '2L Fortune oil') {
      setTimeout(() => {
        document.getElementById('feed-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
    }
  }

  async function loadOrders() {
    const [oRes, bRes] = await Promise.all([
      apiFetch<{ orders: OrderRecord[] }>('/api/orders'),
      apiFetch<{ bookings: ServiceBooking[] }>('/api/services/bookings'),
    ]);
    setOrders(oRes.orders);
    setBookings(bRes.bookings);
  }

  useEffect(() => {
    void apiFetch('/ping').catch(() => undefined);
    if (getStoredToken()) {
      apiFetch<{ user: AuthUser }>('/api/auth/me')
        .then((d) => {
          setUser(d.user);
          if (d.user?.role && d.user.role !== 'customer') {
            setRole(d.user.role as RoleMode);
          }
        })
        .catch(() => setStoredToken(null));
    }
    requestUserGps();
    void runSearch('2L Fortune oil');
    void loadOrders();
  }, []);

  function addToCart(p: ProductMatch, overridePrice?: number, overrideStatus?: string) {
    setCart((prev) => [
      ...prev,
      {
        variantId: p.variantId,
        shopId: p.shopId,
        name: `${p.variantName} (${p.packageSize}${p.unit})`,
        shop: p.shopName,
        price: overridePrice ?? p.price ?? 0,
        status: overrideStatus ?? (p.verificationStatus === 'call_verified' ? 'Call Verified' : 'Verified'),
      },
    ]);
    setCartNotice(`Added ${p.variantName} to your basket!`);
    setTimeout(() => setCartNotice(null), 2500);
  }

  function addAllToCart(items: Array<{ variantId?: string; shopId: string; name?: string; shop?: string; price: number | null; status?: string }>, shopName?: string) {
    const valid = items.filter((p) => p.price !== null && p.price > 0);
    if (valid.length === 0) return;
    setCart((prev) => [
      ...prev,
      ...valid.map((p) => ({
        variantId: p.variantId || 'var-custom',
        shopId: p.shopId,
        name: p.name || 'Grocery Item',
        shop: p.shop || shopName || 'Kirana Store',
        price: p.price!,
        status: p.status || 'Verified',
      })),
    ]);
    const total = valid.reduce((sum, p) => sum + (p.price ?? 0), 0);
    setCartNotice(`Added ${valid.length} items from ${shopName || valid[0]?.shop || 'Kirana'} to basket (₹${total})!`);
    setTimeout(() => setCartNotice(null), 3500);
  }

  async function handlePlaceOrder(deliveryPartner?: string, deliveryFee?: number) {
    await apiFetch('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        items: cart.map((c) => ({ shopId: c.shopId, variantId: c.variantId, quantity: 1 })),
        deliveryPartner: deliveryPartner || 'store_fleet',
        deliveryFee: deliveryFee || 0,
      }),
    });
    setCart([]);
    await loadOrders();
    setRole('customer');
    setCustomerTab('orders');
  }

  function applyBackendUiTrigger(res: SearchResponse) {
    const action = res.uiAction;
    if (!action) {
      setRole('customer');
      setCustomerTab('shop');
      return;
    }

    if (action.type === 'ADD_TO_CART_DIRECT') {
      const candidate = res.products.find(
        (product) =>
          product.inStock &&
          product.price !== null &&
          (product.verificationStatus === 'verified' || product.verificationStatus === 'call_verified')
      ) || res.products[0];
      if (candidate) {
        addToCart(candidate);
        setPendingVoiceProduct(null);
        setRole('customer');
        setCustomerTab('cart');
      }
      return;
    }
    if (action.type === 'ADD_ALL_TO_CART') {
      if (res.products.length > 0) {
        addAllToCart(
          res.products.map((p) => ({
            variantId: p.variantId,
            shopId: p.shopId,
            name: `${p.variantName} (${p.packageSize}${p.unit})`,
            shop: p.shopName,
            price: p.price,
            status: p.verificationStatus === 'call_verified' ? 'Call Verified' : 'Verified',
          })),
          res.nearbyShops?.[0]?.name || res.products[0]?.shopName
        );
        setPendingVoiceProduct(null);
        setRole('customer');
        setCustomerTab('cart');
      }
      return;
    }
    if (action.type === 'OPEN_MONTHLY_BASKET') {
      if (res.monthlyBaskets && res.monthlyBaskets.length > 0) {
        setMonthlyBaskets(res.monthlyBaskets);
      }
      setRole('customer');
      setCustomerTab('shop');
      return;
    }

    if (action.type === 'OPEN_PROFILE_SHEET') {
      setAuthOpen(true);
      return;
    }
    if (action.type === 'OPEN_LANGUAGE_SHEET') {
      setLangOpen(true);
      return;
    }
    if (action.type === 'OPEN_HOME_SHOP') {
      setRole('customer');
      setCustomerTab('shop');
      return;
    }
    if (action.type === 'OPEN_SERVICES_TAB') {
      setServiceQuery(action.filterQuery || '');
      setRole('services');
      return;
    }
    if (action.type === 'PREVIEW_ADD_TO_CART') {
      const candidate = res.products.find((product) => product.inStock && product.price !== null &&
        (product.verificationStatus === 'verified' || product.verificationStatus === 'call_verified'));
      if (candidate) {
        setPendingVoiceProduct(candidate);
        setRole('customer');
        setCustomerTab('cart');
      } else {
        setRole('customer');
        setCustomerTab('shop');
      }
      return;
    }
    if (action.type === 'OPEN_CART_TAB') {
      setPendingVoiceProduct(null);
      setRole('customer');
      setCustomerTab('cart');
      return;
    }
    if (action.type === 'OPEN_ORDERS_TAB') {
      void loadOrders();
      setRole('customer');
      setCustomerTab('orders');
      return;
    }
    if (action.type === 'OPEN_ADMIN_TAB') {
      if (isAdmin) setRole('admin');
      return;
    }
    if (action.type === 'OPEN_INVENTORY_TAB') {
      setRole('retailer');
      setRetailerSection('inventory');
      setRetailerInventoryFilter(action.filterQuery === 'low-stock' ? 'low-stock' : 'all');
      setTimeout(() => document.getElementById('retailer-inventory')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
      return;
    }
    if (action.type === 'OPEN_RETAILER_SALES') {
      setRole('retailer');
      setRetailerSection('sales');
      setTimeout(() => document.getElementById('retailer-sales')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
      return;
    }
    if (action.type === 'OPEN_RETAILER_STAFF') {
      setRole('retailer');
      setRetailerSection('staff');
      setTimeout(() => document.getElementById('retailer-staff')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
      return;
    }
    if (action.type === 'OPEN_RETAILER_REPORT') {
      setRole('retailer');
      setRetailerSection('report');
      setTimeout(() => document.getElementById('retailer-report')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
      return;
    }
    if (action.type === 'OPEN_RETAILER_CATALOG') {
      setRole('retailer');
      setRetailerSection('catalog');
      setTimeout(() => document.getElementById('retailer-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120);
      return;
    }
    if (action.type === 'OPEN_RETAILER_TAB' || action.type === 'OPEN_SUPPLIER_TAB' || action.type === 'OPEN_COURIER_TAB') {
      setRole(action.targetRole);
      if (action.targetRole === 'retailer') setRetailerSection('overview');
      setCartNotice(`Switched to ${action.targetRole.toUpperCase()} workspace.`);
      setTimeout(() => setCartNotice(null), 3500);
      return;
    }

    setRole(action.targetRole || 'customer');
    setCustomerTab(action.targetTab || 'shop');
    if (action.scrollToFeed) {
      setTimeout(() => {
        document.getElementById('feed-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 90);
    }
  }

  async function handleVoiceProcess(phrase: string) {
    const res = await apiFetch<
      SearchResponse & {
        tts?: { audioBase64: string | null; languageCode: string };
      }
    >('/api/voice/sarvam', {
      method: 'POST',
      body: JSON.stringify({
        transcript: phrase,
        language: lang,
        userName: user?.fullName,
        speakReply: true,
        lat: userLocation?.lat,
        lng: userLocation?.lng,
      }),
    });
    setPendingVoiceProduct(null);
    setQuery(phrase);
    setProducts(res.products);
    setKnowledge(res.knowledge);
    setNearbyShops(res.nearbyShops ?? []);
    if (res.monthlyBaskets) {
      setMonthlyBaskets(res.monthlyBaskets);
    }
    setAnswer(res.answer);
    setVoiceOpen(false);
    applyBackendUiTrigger(res);

    // Play customized voice response via Sarvam Bulbul TTS or browser SpeechSynthesis fallback
    if (res.tts?.audioBase64) {
      const audio = new Audio(`data:audio/wav;base64,${res.tts.audioBase64}`);
      void audio.play().catch(() => undefined);
    } else if (res.answer && 'speechSynthesis' in window) {
      const utter = new SpeechSynthesisUtterance(res.answer);
      utter.lang = res.tts?.languageCode || (lang === 'hi' ? 'hi-IN' : 'en-IN');
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
    }
  }

  return (
    <div className="app">
      <Header
        user={user}
        strings={strings}
        gpsActive={Boolean(userLocation)}
        onRequestGps={requestUserGps}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenLanguage={() => setLangOpen(true)}
      />

      <RoleSwitcher
        activeRole={role}
        isAdmin={isAdmin}
        strings={strings}
        onSelectRole={(r) => {
          if (r === 'admin' && !isAdmin) return;
          setRole(r);
          if (r === 'customer') setCustomerTab('shop');
        }}
      />

      <main className="main">
        {role === 'customer' && customerTab === 'shop' && (
          <ShopView
            query={query}
            strings={strings}
            products={products}
            knowledge={knowledge}
            nearbyShops={nearbyShops}
            monthlyBaskets={monthlyBaskets}
            answer={answer}
            onQueryChange={setQuery}
            onSearch={runSearch}
            onAddToCart={(p) => addToCart(p)}
            onBuyAllFromShop={(basket) => {
              addAllToCart(
                basket.items
                  .filter((it) => it.inStock && it.price !== null)
                  .map((it) => ({
                    variantId: it.variantId || 'var-custom',
                    shopId: basket.shopId,
                    name: `${it.variantName || it.requestedItem} (${it.packageSize || 1}${it.unit || 'pack'})`,
                    shop: basket.shopName,
                    price: it.price,
                    status: 'Verified',
                  })),
                basket.shopName
              );
              setRole('customer');
              setCustomerTab('cart');
            }}
            onCloseMonthlyBaskets={() => setMonthlyBaskets(null)}
            onOpenVoice={() => setVoiceOpen(true)}
            onOpenOrders={() => setCustomerTab('orders')}
            onOpenServices={(q) => {
              if (q) setServiceQuery(q);
              setRole('services');
            }}
            onOpenWholesale={() => setRole('supplier')}
            onOpenCourier={() => setRole('courier')}
          />
        )}
        {role === 'customer' && customerTab === 'cart' && (
          <CartView
            items={cart}
            strings={strings}
            pendingVoiceItem={pendingVoiceProduct}
            onConfirmVoiceAdd={() => {
              if (pendingVoiceProduct) {
                addToCart(pendingVoiceProduct);
                setAnswer('Added ' + pendingVoiceProduct.variantName + ' to your cart after confirmation.');
                setPendingVoiceProduct(null);
              }
            }}
            onCancelVoiceAdd={() => setPendingVoiceProduct(null)}
            onPlaceOrder={handlePlaceOrder}
          />
        )}
        {role === 'customer' && customerTab === 'orders' && (
          <OrdersView orders={orders} bookings={bookings} strings={strings} />
        )}
        {role === 'retailer' && (
          <RetailerView
            strings={strings}
            inventoryFilter={retailerInventoryFilter}
            activeSection={retailerSection}
            onSectionChange={setRetailerSection}
            onProductAdded={() => void runSearch(query)}
          />
        )}
        {role === 'supplier' && <SupplierView strings={strings} />}
        {role === 'courier' && <CourierView strings={strings} />}
        {role === 'services' && (
          <ServicesView
            initialQuery={serviceQuery}
            strings={strings}
            onBooked={() => {
              void loadOrders();
              setRole('customer');
              setCustomerTab('orders');
            }}
          />
        )}
        {role === 'admin' && isAdmin && <AdminView />}
      </main>

      <VoiceSheet
        open={voiceOpen}
        hindi={lang === 'hi'}
        onClose={() => setVoiceOpen(false)}
        onProcessVoice={handleVoiceProcess}
      />

      <AuthSheet
        open={authOpen}
        user={user}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={(u) => {
          setUser(u);
          if (u?.role) {
            const r = u.role as RoleMode;
            setRole(r);
            if (r === 'customer') setCustomerTab('shop');
            if (r === 'retailer') setRetailerSection('overview');
            setCartNotice(`Welcome ${u.fullName}! Switched to ${String(u.role).toUpperCase()} workspace.`);
            setTimeout(() => setCartNotice(null), 3500);
          }
        }}
        onSwitchWorkspace={(r) => {
          setRole(r);
          setAuthOpen(false);
        }}
      />

      <LanguageSheet
        open={langOpen}
        current={lang}
        title={strings.translateTitle}
        onClose={() => setLangOpen(false)}
        onSelect={(next) => {
          setLang(next);
          document.documentElement.lang = next;
        }}
      />

      {cartNotice && (
        <div style={{ position: 'fixed', bottom: 76, left: 16, right: 16, zIndex: 99, display: 'flex', justifyContent: 'center', pointerEvents: 'none' }}>
          <Badge tone="ok" icon="shopping_bag">{cartNotice}</Badge>
        </div>
      )}

      <BottomNav
        activeRole={role}
        customerTab={customerTab}
        cartCount={cart.length}
        strings={strings}
        onNavigateCustomer={(tab) => {
          setRole('customer');
          setCustomerTab(tab);
          if (tab === 'orders') void loadOrders();
        }}
        onOpenProfile={() => setAuthOpen(true)}
        onOpenVoice={() => setVoiceOpen(true)}
      />
    </div>
  );
}
