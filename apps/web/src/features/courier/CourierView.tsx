import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiFetch } from '../../lib/api';
import type { CourierPartner, DeliveryAssignment } from '../../types/api';

export function CourierView() {
  const [partners, setPartners] = useState<CourierPartner[]>([]);
  const [jobs, setJobs] = useState<DeliveryAssignment[]>([]);

  async function load() {
    const [pRes, jRes] = await Promise.all([
      apiFetch<{ partners: CourierPartner[] }>('/api/logistics/partners'),
      apiFetch<{ assignments: DeliveryAssignment[] }>('/api/logistics/assignments'),
    ]);
    setPartners(pRes.partners);
    setJobs(jRes.assignments);
  }

  useEffect(() => { void load(); }, []);

  async function act(id: string, action: 'accept' | 'pickup' | 'deliver', courierPartnerId?: string) {
    await apiFetch(`/api/logistics/assignments/${id}/${action}`, {
      method: 'POST',
      body: JSON.stringify({ courierPartnerId }),
    });
    void load();
  }

  return (
    <>
      <div className="sec-label"><span>Courier &amp; Logistics</span><span>Independent + 3PL</span></div>
      {partners.map((p) => (
        <Card key={p.id}>
          <div className="row">
            <span className="title">{p.displayName}</span>
            <Badge tone="info">{p.partnerType}</Badge>
          </div>
          <div className="sub">{p.providerName} • {p.vehicleType} • Earnings ₹{p.totalEarningsInr}</div>
        </Card>
      ))}
      <div className="sec-label"><span>Delivery Assignments</span></div>
      {jobs.map((j) => (
        <Card key={j.id}>
          <div className="row">
            <span className="title">#{j.assignmentCode} • ₹{j.payoutInr}</span>
            <Badge tone="ok">{j.status}</Badge>
          </div>
          <div className="sub">{j.pickupAddress} → {j.dropoffAddress}</div>
          {j.status === 'open' && (
            <div className="row">
              <Button variant="add" style={{ flex: 1 }} onClick={() => act(j.id, 'accept', 'cour-1')}>Accept (Independent)</Button>
              <Button variant="outline" style={{ flex: 1 }} onClick={() => act(j.id, 'accept', 'cour-3')}>Dispatch Porter</Button>
            </div>
          )}
          {j.status === 'assigned' && (
            <Button variant="add" onClick={() => act(j.id, 'pickup')}>Confirm Pickup</Button>
          )}
          {j.status === 'picked_up' && (
            <Button variant="primary" onClick={() => act(j.id, 'deliver')}>Complete Delivery (OTP {j.podOtp})</Button>
          )}
        </Card>
      ))}
    </>
  );
}
