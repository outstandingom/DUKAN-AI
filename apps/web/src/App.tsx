import { useEffect, useState } from 'react';
import { BottomNav } from './components/layout/BottomNav';
import { Header } from './components/layout/Header';
import { RoleSwitcher } from './components/layout/RoleSwitcher';
import { LanguageSheet } from './components/ui/LanguageSheet';
import { AuthSheet } from './features/auth/AuthSheet';
import { getStrings, type AppLanguage } from './lib/i18n';
import { AdminView } from './features/admin/AdminView';
import { CourierView } from './features/courier/CourierView';
import { CallVerifySheet } from './features/customer/CallVerifySheet';
import { CartView } from './features/customer/CartView';
import { OrdersView } from './features/customer/OrdersView';
import { ShopView } from './features/customer/ShopView';
import { VoiceSheet } from './features/customer/VoiceSheet';
import { RetailerView } from './features/retailer/RetailerView';
import { ServicesView } from './features/services/ServicesView';
import { SupplierView } from './features/supplier/SupplierView';
import { apiFetch, getStoredToken, setStoredToken } from './lib/api';
import type {
  AuthUser,
  CartItem,
  CustomerTab,
  OrderRecord,
  ProductMatch,
  RetrievedKnowledge,
  RoleMode,
  SearchResponse,
  ServiceBooking,
} from './types/api';

export function App() {
  const [role, setRole] = useState<RoleMode>('customer');
  const [customerTab, setCustomerTab] = useState<CustomerTab>('shop');
  const [lang, setLang] = useState<AppLanguage>('en');
  const [langOpen, setLangOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);

  const strings = getStrings(lang);

  const [query, setQuery] = useState('2L Fortune oil');
  const [products, setProducts] = useState<ProductMatch[]>([]);
  const [knowledge, setKnowledge] = useState<RetrievedKnowledge[]>([]);
  const [answer, setAnswer] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [bookings, setBookings] = useState<ServiceBooking[]>([]);
  const [serviceQuery, setServiceQuery] = useState('');

  const [callTarget, setCallTarget] = useState<ProductMatch | null>(null);
  const [verifiedPrice, setVerifiedPrice] = useState<number | null>(null);
  const [verifiedStock, setVerifiedStock] = useState<number | null>(null);

  const isAdmin = user?.role === 'admin' || new URLSearchParams(window.location.search).get('admin') === '1';

  async function runSearch(q: string) {
    const res = await apiFetch<SearchResponse>(`/api/search?q=${encodeURIComponent(q)}`);
    setProducts(res.products);
    setKnowledge(res.knowledge);
    setAnswer(res.answer);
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
    if (getStoredToken()) {
      apiFetch<{ user: AuthUser }>('/api/auth/me')
        .then((d) => setUser(d.user))
        .catch(() => setStoredToken(null));
    }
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
  }

  async function handleOpenCall(p: ProductMatch) {
    setCallTarget(p);
    setVerifiedPrice(null);
    setVerifiedStock(null);
    const res = await apiFetch<{ updatedPrice: number; updatedStock: number }>('/api/call/verify', {
      method: 'POST',
      body: JSON.stringify({ shopId: p.shopId, productId: p.productId, variantId: p.variantId }),
    });
    setVerifiedPrice(res.updatedPrice);
    setVerifiedStock(res.updatedStock);
    void runSearch(query);
  }

  async function handlePlaceOrder() {
    await apiFetch('/api/orders', {
      method: 'POST',
      body: JSON.stringify({ items: cart.map((c) => ({ shopId: c.shopId, variantId: c.variantId, quantity: 1 })) }),
    });
    setCart([]);
    await loadOrders();
    setRole('customer');
    setCustomerTab('orders');
  }

  async function handleVoiceProcess(phrase: string) {
    const lower = phrase.toLowerCase();
    if (/\b(electrician|plumber|ac repair|mechanic|salon)\b/i.test(lower)) {
      setVoiceOpen(false);
      setServiceQuery(lower.match(/\b(electrician|plumber|ac repair|mechanic|salon)\b/i)?.[0] ?? phrase);
      setRole('services');
      return;
    }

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
      }),
    });
    setQuery(phrase);
    setProducts(res.products);
    setKnowledge(res.knowledge);
    setAnswer(res.answer);
    setVoiceOpen(false);
    setRole('customer');
    setCustomerTab('shop');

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
            answer={answer}
            onQueryChange={setQuery}
            onSearch={runSearch}
            onAddToCart={(p) => addToCart(p)}
            onOpenCall={handleOpenCall}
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
          <CartView items={cart} strings={strings} onPlaceOrder={handlePlaceOrder} />
        )}
        {role === 'customer' && customerTab === 'orders' && (
          <OrdersView orders={orders} bookings={bookings} strings={strings} />
        )}
        {role === 'retailer' && <RetailerView strings={strings} />}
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
        onAuthenticated={setUser}
      />

      <CallVerifySheet
        open={Boolean(callTarget)}
        target={callTarget}
        verifiedPrice={verifiedPrice}
        verifiedStock={verifiedStock}
        onClose={() => setCallTarget(null)}
        onConfirmAdd={() => {
          if (callTarget && verifiedPrice !== null) {
            addToCart(callTarget, verifiedPrice, 'Call Verified');
          }
          setCallTarget(null);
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
