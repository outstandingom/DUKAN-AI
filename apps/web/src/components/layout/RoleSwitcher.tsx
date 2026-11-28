import type { UiStrings } from '../../lib/i18n';
import type { RoleMode } from '../../types/api';

interface RoleSwitcherProps {
  activeRole: RoleMode;
  isAdmin: boolean;
  strings: UiStrings;
  onSelectRole: (role: RoleMode) => void;
}

export function RoleSwitcher({ activeRole, isAdmin, strings, onSelectRole }: RoleSwitcherProps) {
  const baseRoles: Array<{ id: RoleMode; label: string; icon: string }> = [
    { id: 'customer', label: strings.roleCustomer, icon: 'person' },
    { id: 'retailer', label: strings.roleRetailer, icon: 'storefront' },
    { id: 'supplier', label: strings.roleSupplier, icon: 'warehouse' },
    { id: 'courier', label: strings.roleCourier, icon: 'local_shipping' },
    { id: 'services', label: strings.roleServices, icon: 'handyman' },
  ];

  const roles = isAdmin
    ? [...baseRoles, { id: 'admin' as RoleMode, label: strings.roleAdmin, icon: 'admin_panel_settings' }]
    : baseRoles;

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
