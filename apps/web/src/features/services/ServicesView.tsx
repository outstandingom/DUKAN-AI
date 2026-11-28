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

export function ServicesView({ initialQuery = '', onBooked }: ServicesViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const [services, setServices] = useState<ServiceOffering[]>([]);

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

  return (
    <>
      <div className="sec-label"><span>Local Services (Available Today)</span><span>Bhopal</span></div>
      <SearchBar
        icon="build"
        value={query}
        onChange={(val) => { setQuery(val); void load(val); }}
        placeholder="Electrician, plumber, AC repair..."
      />
      {services.map((s) => (
        <Card key={s.id}>
          <div className="row">
            <span className="title">{s.title}</span>
            <span className="price">₹{s.baseVisitFee}</span>
          </div>
          <div className="sub">{s.providerName} • {s.locality} ({s.distanceKm} km)</div>
          <div className="row">
            <Badge tone="ok">{s.availableToday ? 'Available Today' : 'Next Day'}</Badge>
            <Button variant="add" onClick={() => book(s.id)}>Book Now</Button>
          </div>
        </Card>
      ))}
    </>
  );
}
