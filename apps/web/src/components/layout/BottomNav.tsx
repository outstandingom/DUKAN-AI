import type { UiStrings } from '../../lib/i18n';
import type { CustomerTab, RoleMode } from '../../types/api';

interface BottomNavProps {
  activeRole: RoleMode;
  customerTab: CustomerTab;
  cartCount: number;
  strings: UiStrings;
  onNavigateCustomer: (tab: CustomerTab) => void;
  onOpenProfile: () => void;
  onOpenVoice: () => void;
}

export function BottomNav({
  activeRole,
  customerTab,
  cartCount,
  strings,
  onNavigateCustomer,
  onOpenProfile,
  onOpenVoice,
}: BottomNavProps) {
  return (
    <nav className="nav">
      <button
        className={`nav-btn ${activeRole === 'customer' && customerTab === 'shop' ? 'active' : ''}`}
        onClick={() => onNavigateCustomer('shop')}
      >
        <span className="material-symbols-rounded">storefront</span>
        <span>{strings.roleCustomer}</span>
      </button>

      <button
        className={`nav-btn ${activeRole === 'customer' && customerTab === 'cart' ? 'active' : ''}`}
        onClick={() => onNavigateCustomer('cart')}
      >
        <span className="material-symbols-rounded">shopping_basket</span>
        <span>{strings.basket}</span>
        {cartCount > 0 && <span className="badge-dot">{cartCount}</span>}
      </button>

      <div className="mic-slot">
        <button className="mic-fab" onClick={onOpenVoice} aria-label="Speak">
          <span className="material-symbols-rounded">mic</span>
        </button>
        <span className="mic-label">{strings.speakLabel}</span>
      </div>

      <button
        className={`nav-btn ${activeRole === 'customer' && customerTab === 'orders' ? 'active' : ''}`}
        onClick={() => onNavigateCustomer('orders')}
      >
        <span className="material-symbols-rounded">receipt_long</span>
        <span>{strings.orders}</span>
      </button>

      <button
        className="nav-btn"
        onClick={onOpenProfile}
      >
        <span className="material-symbols-rounded">person</span>
        <span>{strings.profile}</span>
      </button>
    </nav>
  );
}
