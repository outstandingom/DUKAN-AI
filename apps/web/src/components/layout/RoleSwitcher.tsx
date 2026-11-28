import type { RoleMode } from '../../types/api';

interface RoleSwitcherProps {
  activeRole: RoleMode;
  isAdmin: boolean;
  onSelectRole: (role: RoleMode) => void;
}

const BASE_ROLES: Array<{ id: RoleMode; label: string; icon: string }> = [
  { id: 'customer', label: 'Customer', icon: 'person' },
  { id: 'retailer', label: 'Retailer', icon: 'storefront' },
  { id: 'supplier', label: 'Supplier', icon: 'warehouse' },
  { id: 'courier', label: 'Courier', icon: 'local_shipping' },
  { id: 'services', label: 'Services', icon: 'handyman' },
];

export function RoleSwitcher({ activeRole, isAdmin, onSelectRole }: RoleSwitcherProps) {
  const roles = isAdmin
    ? [...BASE_ROLES, { id: 'admin' as RoleMode, label: 'Admin', icon: 'admin_panel_settings' }]
    : BASE_ROLES;

  return (
    <div className={`role-strip ${isAdmin ? 'has-admin' : ''}`}>
      {roles.map((r) => (
        <button
          key={r.id}
          className={`role-pill ${activeRole === r.id ? 'active' : ''}`}
          onClick={() => onSelectRole(r.id)}
        >
          <span className="material-symbols-rounded">{r.icon}</span>
          <span>{r.label}</span>
        </button>
      ))}
    </div>
  );
}
