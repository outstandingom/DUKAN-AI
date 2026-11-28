import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { SearchBar } from '../../components/ui/SearchBar';
import { apiFetch } from '../../lib/api';
import type { ServiceOffering } from '../../types/api';

interface ServicesViewProps {
  initialQuery?: string;
  onBooked: () => void;
}

const SERVICE_CATS = [
  { id: '', label: 'All Services', sub: 'सभी सेवाएं', icon: 'apps', bg: '#EBF2F1', color: '#0F3433' },
  { id: 'electrician', label: 'Electrician', sub: 'इलेक्ट्रीशियन', icon: 'bolt', bg: '#FEF5E7', color: '#9A5B13' },
  { id: 'ac_repair', label: 'AC Repair', sub: 'एसी सर्विस', icon: 'ac_unit', bg: '#EFF6FF', color: '#1D4ED8' },
  { id: 'plumber', label: 'Plumber', sub: 'प्लंबर', icon: 'plumbing', bg: '#EAF5EF', color: '#146C43' },
];

export function ServicesView({ initialQuery = '', onBooked }: ServicesViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [services, setServices] = useState<ServiceOffering[]>([]);
  const [showProviderForm, setShowProviderForm] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('electrician');
  const [fee, setFee] = useState('199');
  const [notice, setNotice] = useState<string | null>(null);

  async function load(q: string) {
    const res = await apiFetch<{ services: ServiceOffering[] }>(`/api/services?q=${encodeURIComponent(q)}`);
    setServices(res.services);
  }

  useEffect(() => {
    setQuery(initialQuery);
    void load(initialQuery);
  }, [initialQuery]);

  async function book(serviceId: string) {
    await apiFetch('/api/services/bookings', { method: 'POST', body: JSON.stringify({ serviceId }) });
    onBooked();
  }

  async function listNewService() {
    if (!title.trim()) return;
    await apiFetch('/api/services', {
      method: 'POST',
      body: JSON.stringify({ title: title.trim(), category, baseVisitFee: Number(fee) || 199 }),
    });
    setTitle('');
    setShowProviderForm(false);
    setNotice('Service listed & available for city bookings');
    void load(query);
  }

  return (
    <>
      <div className="editorial-hero">
        <div className="hero-pill">
          <span className="hero-pill-dot" />
          City Services • Verified Professionals
        </div>
        <h1 className="editorial-h1">
          Book Local Pros, <span>Available Today.</span>
        </h1>
        <p className="editorial-sub">
          Discover verified electricians, plumbers, AC technicians, and salons—or list your own local service business.
        </p>
      </div>

      {notice && <Badge tone="ok" icon="check_circle">{notice}</Badge>}

      <SearchBar
        icon="build"
        value={query}
        onChange={(val) => { setQuery(val); void load(val); }}
        onSubmit={(val) => void load(val)}
        placeholder="Electrician, plumber, AC repair..."
      />

      <div className="dept-grid">
        {SERVICE_CATS.map((c) => (
          <button
            key={c.id || 'all'}
            className={`dept-tile ${query === c.id ? 'active' : ''}`}
            onClick={() => { setQuery(c.id); void load(c.id); }}
          >
            <div className="dept-icon" style={{ background: c.bg, color: c.color }}>
              <span className="material-symbols-rounded">{c.icon}</span>
            </div>
            <div>
              <div className="dept-title">{c.label}</div>
              <div className="dept-sub">{c.sub}</div>
            </div>
          </button>
        ))}
      </div>

      <div className="sec-label">
        <span>Available Providers Today</span>
        <span>{services.length} Verified</span>
      </div>
      {services.map((s) => (
        <Card key={s.id}>
          <div className="row">
            <div>
              <div className="title">{s.title}</div>
              <div className="sub">{s.providerName} • {s.locality} ({s.distanceKm} km)</div>
            </div>
            <div className="price">₹{s.baseVisitFee}</div>
          </div>
          <div className="row">
            <Badge tone="ok" icon="event_available">{s.availableToday ? 'Available Today' : 'Next Day'}</Badge>
            <Button variant="primary" style={{ width: 'auto', height: 36 }} onClick={() => book(s.id)}>
              Book Slot
            </Button>
          </div>
        </Card>
      ))}

      <div className="sec-label">
        <span>For Service Providers</span>
        <button className="lang-btn" onClick={() => setShowProviderForm((v) => !v)}>
          {showProviderForm ? 'Close' : '+ List Service'}
        </button>
      </div>
      {showProviderForm && (
        <Card>
          <input className="search-bar" style={{ width: '100%', fontSize: '0.84rem' }} placeholder="Service Title (e.g. Home Salon & Grooming)" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="row">
            <select className="search-bar" style={{ flex: 2, fontSize: '0.84rem' }} value={category} onChange={(e) => setCategory(e.target.value)}>
              <option value="electrician">Electrician</option>
              <option value="plumber">Plumber</option>
              <option value="ac_repair">AC Repair</option>
              <option value="mechanic">Mechanic</option>
              <option value="salon">Salon</option>
            </select>
            <input className="search-bar" style={{ flex: 1, fontSize: '0.84rem' }} placeholder="Fee ₹" value={fee} onChange={(e) => setFee(e.target.value)} />
          </div>
          <Button variant="primary" icon="add_circle" onClick={listNewService}>
            Publish Service Offering
          </Button>
        </Card>
      )}
    </>
  );
}
