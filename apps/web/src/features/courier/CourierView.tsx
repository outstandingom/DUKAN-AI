import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiFetch } from '../../lib/api';
import type { CourierPartner, DeliveryAssignment } from '../../types/api';

export function CourierView() {
  const [partners, setPartners] = useState<CourierPartner[]>([]);
  const [jobs, setJobs] = useState<DeliveryAssignment[]>([]);
  const [partnerName, setPartnerName] = useState('');
  const [vehicleType, setVehicleType] = useState('bike');
  const [notice, setNotice] = useState<string | null>(null);

  async function load() {
    const [pRes, jRes] = await Promise.all([
      apiFetch<{ partners: CourierPartner[] }>('/api/logistics/partners'),
      apiFetch<{ assignments: DeliveryAssignment[] }>('/api/logistics/assignments'),
    ]);
    setPartners(pRes.partners);
    setJobs(jRes.assignments);
  }

  useEffect(() => { void load(); }, []);

  async function registerPartner() {
    if (!partnerName.trim()) return;
    await apiFetch('/api/logistics/partners', {
      method: 'POST',
      body: JSON.stringify({ displayName: partnerName.trim(), vehicleType }),
    });
    setPartnerName('');
    setNotice('Registered as independent delivery partner');
    void load();
  }

  async function act(id: string, action: 'accept' | 'pickup' | 'deliver', courierPartnerId?: string) {
    await apiFetch(`/api/logistics/assignments/${id}/${action}`, {
      method: 'POST',
      body: JSON.stringify({ courierPartnerId }),
    });
    setNotice(`Delivery ${action} confirmed`);
    void load();
  }

  const totalEarnings = partners.reduce((s, p) => s + p.totalEarningsInr, 0);
  const openJobs = jobs.filter((j) => j.status !== 'delivered').length;

  return (
    <>
      <div className="editorial-hero">
        <div className="hero-pill">
          <span className="hero-pill-dot" />
          Hyperlocal Logistics • Independent &amp; 3PL
        </div>
        <h1 className="editorial-h1">
          Accept Jobs, <span>Deliver Live.</span>
        </h1>
        <p className="editorial-sub">
          Register as an independent courier or dispatch via Porter &amp; Shadowfax, confirm pickup, and complete OTP proof of delivery.
        </p>
      </div>

      <div className="metrics">
        <div className="metric">
          <div className="sub">Fleet Earnings</div>
          <div className="metric-val">₹{totalEarnings}</div>
        </div>
        <div className="metric">
          <div className="sub">Active Assignments</div>
          <div className="metric-val">{openJobs}</div>
        </div>
      </div>

      {notice && <Badge tone="ok" icon="check_circle">{notice}</Badge>}

      <div className="sec-label">
        <span>Register Independent Partner</span>
        <span>Instant Onboarding</span>
      </div>
      <Card>
        <div className="row">
          <input
            className="search-bar"
            style={{ flex: 2, fontSize: '0.82rem' }}
            placeholder="Your Name (e.g. Rohit Verma)"
            value={partnerName}
            onChange={(e) => setPartnerName(e.target.value)}
          />
          <select
            className="search-bar"
            style={{ flex: 1, fontSize: '0.82rem' }}
            value={vehicleType}
            onChange={(e) => setVehicleType(e.target.value)}
          >
            <option value="bike">Bike</option>
            <option value="e-scooter">E-Scooter</option>
            <option value="mini-van">Mini-Van</option>
          </select>
        </div>
        <Button variant="primary" icon="two_wheeler" onClick={registerPartner}>
          Register as Delivery Partner
        </Button>
      </Card>

      <div className="sec-label">
        <span>Delivery Assignments</span>
        <span>{jobs.length} Jobs</span>
      </div>
      {jobs.map((j) => (
        <Card key={j.id}>
          <div className="row">
            <span className="title">#{j.assignmentCode} • Payout ₹{j.payoutInr}</span>
            <Badge tone={j.status === 'delivered' ? 'ok' : 'warn'}>{j.status}</Badge>
          </div>
          <div className="sub">{j.pickupAddress} → {j.dropoffAddress}</div>
          {j.status === 'open' && (
            <div className="row">
              <Button variant="primary" style={{ flex: 1, height: 36 }} onClick={() => act(j.id, 'accept', 'cour-1')}>
                Accept (Self)
              </Button>
              <Button variant="outline" style={{ flex: 1 }} onClick={() => act(j.id, 'accept', 'cour-3')}>
                Dispatch Porter
              </Button>
            </div>
          )}
          {j.status === 'assigned' && (
            <Button variant="add" icon="inventory" onClick={() => act(j.id, 'pickup')}>
              Confirm Pickup
            </Button>
          )}
          {j.status === 'picked_up' && (
            <Button variant="primary" icon="verified" onClick={() => act(j.id, 'deliver')}>
              Complete Delivery (POD OTP {j.podOtp})
            </Button>
          )}
        </Card>
      ))}

      <div className="sec-label">
        <span>Connected Couriers &amp; 3PL APIs</span>
        <span>{partners.length} Active</span>
      </div>
      {partners.map((p) => (
        <Card key={p.id}>
          <div className="row">
            <span className="title">{p.displayName}</span>
            <Badge tone="info">{p.partnerType}</Badge>
          </div>
          <div className="sub">{p.providerName} • {p.vehicleType} • Earnings ₹{p.totalEarningsInr}</div>
        </Card>
      ))}
    </>
  );
}
