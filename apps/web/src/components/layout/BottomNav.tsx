import type { CustomerTab, RoleMode } from '../../types/api';

interface BottomNavProps {
  activeRole: RoleMode;
  customerTab: CustomerTab;
  cartCount: number;
  hindi: boolean;
  onNavigateCustomer: (tab: CustomerTab) => void;
  onSelectServices: () => void;
  onOpenVoice: () => void;
}

export function BottomNav({
  activeRole,
  customerTab,
  cartCount,
  hindi,
  onNavigateCustomer,
  onSelectServices,
  onOpenVoice,
}: BottomNavProps) {
  return (
    <nav className="nav">
      <button
        className={`nav-btn ${activeRole === 'customer' && customerTab === 'shop' ? 'active' : ''}`}
        onClick={() => onNavigateCustomer('shop')}
      >
        <span className="material-symbols-rounded">storefront</span>
        <span>Shop</span>
      </button>

      <button
        className={`nav-btn ${activeRole === 'customer' && customerTab === 'cart' ? 'active' : ''}`}
        onClick={() => onNavigateCustomer('cart')}
      >
        <span className="material-symbols-rounded">shopping_basket</span>
        <span>Basket</span>
        {cartCount > 0 && <span className="badge-dot">{cartCount}</span>}
      </button>

      <div className="mic-slot">
        <button className="mic-fab" onClick={onOpenVoice} aria-label="Speak">
          <span className="material-symbols-rounded">mic</span>
        </button>
        <span className="mic-label">{hindi ? 'बोलें' : 'Speak'}</span>
      </div>

      <button
        className={`nav-btn ${activeRole === 'customer' && customerTab === 'orders' ? 'active' : ''}`}
        onClick={() => onNavigateCustomer('orders')}
      >
        <span className="material-symbols-rounded">receipt_long</span>
        <span>Orders</span>
      </button>

      <button
        className={`nav-btn ${activeRole === 'services' ? 'active' : ''}`}
        onClick={onSelectServices}
      >
        <span className="material-symbols-rounded">handyman</span>
        <span>Services</span>
      </button>
    </nav>
  );
}
