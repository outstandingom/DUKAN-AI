import { useEffect, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { apiFetch } from '../../lib/api';
import type { BusinessProfile } from '../../types/api';

interface AdminOverview {
  businesses: BusinessProfile[];
  disputes: Array<{ id: string; referenceCode: string; reason: string; status: string }>;
  stats: { totalBusinesses: number; pendingVerifications: number; b2cOrders: number; b2bProcurements: number; openDeliveries: number };
}

export function AdminView() {
  const [tab, setTab] = useState<'admin' | 'ingest' | 'eval'>('admin');
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [reviewItems, setReviewItems] = useState<Array<{ id: string; rawName: string; suggestedLabel: string; status: string }>>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [ingestMsg, setIngestMsg] = useState<string | null>(null);
  const [evalStats, setEvalStats] = useState<{ recallAt5: number; precisionAt5: number; wrongBrandRate: number; groundedRate: number } | null>(null);

  async function loadAll() {
    const [ov, rev, ev] = await Promise.all([
      apiFetch<AdminOverview>('/api/admin/overview'),
      apiFetch<{ pendingCount: number; items: Array<{ id: string; rawName: string; suggestedLabel: string; status: string }> }>('/api/ops/review'),
      apiFetch<{ recallAt5: number; precisionAt5: number; wrongBrandRate: number; groundedRate: number }>('/api/ops/eval'),
    ]);
    setOverview(ov);
    setReviewItems(rev.items);
    setPendingCount(rev.pendingCount);
    setEvalStats(ev);
  }

  useEffect(() => { void loadAll(); }, []);

  async function verifyBiz(id: string) {
    await apiFetch(`/api/admin/businesses/${id}/verify`, { method: 'POST', body: JSON.stringify({ status: 'verified' }) });
    void loadAll();
  }

  async function resolveDispute(id: string) {
    await apiFetch(`/api/admin/disputes/${id}/resolve`, { method: 'POST' });
    void loadAll();
  }

  async function runIngest() {
    const res = await apiFetch<{ syncedCount: number; queuedForReviewCount: number }>('/api/ops/ingest', { method: 'POST', body: '{}' });
    setIngestMsg(`${res.syncedCount} synced • ${res.queuedForReviewCount} queued`);
    void loadAll();
  }

  async function resolveReview(id: string, decision: 'approved' | 'rejected') {
    await apiFetch(`/api/ops/review/${id}`, { method: 'POST', body: JSON.stringify({ decision }) });
    void loadAll();
  }

  return (
    <>
      <div className="seg">
        <button className={`seg-btn ${tab === 'admin' ? 'active' : ''}`} onClick={() => setTab('admin')}>Admin</button>
        <button className={`seg-btn ${tab === 'ingest' ? 'active' : ''}`} onClick={() => setTab('ingest')}>Ingest</button>
        <button className={`seg-btn ${tab === 'eval' ? 'active' : ''}`} onClick={() => setTab('eval')}>RAG Eval</button>
      </div>

      {tab === 'admin' && overview && (
        <>
          <div className="metrics">
            <div className="metric"><div className="sub">Businesses</div><div className="metric-val">{overview.stats.totalBusinesses}</div></div>
            <div className="metric"><div className="sub">Pending Verify</div><div className="metric-val">{overview.stats.pendingVerifications}</div></div>
            <div className="metric"><div className="sub">B2C / B2B</div><div className="metric-val">{overview.stats.b2cOrders} / {overview.stats.b2bProcurements}</div></div>
            <div className="metric"><div className="sub">Open Deliveries</div><div className="metric-val">{overview.stats.openDeliveries}</div></div>
          </div>
          {overview.businesses.filter((b) => b.verificationStatus === 'pending').map((b) => (
            <Card key={b.id}>
              <div className="row"><span className="title">{b.name}</span><Button variant="add" onClick={() => verifyBiz(b.id)}>Verify</Button></div>
              <div className="sub">{b.locality} • Roles: {b.roles.join(', ')}</div>
            </Card>
          ))}
          {overview.disputes.map((d) => (
            <Card key={d.id}>
              <div className="row"><span className="title">Dispute #{d.referenceCode}</span><Badge tone="warn">{d.status}</Badge></div>
              <div className="sub">{d.reason}</div>
              {d.status === 'open' && <Button variant="outline" onClick={() => resolveDispute(d.id)}>Resolve</Button>}
            </Card>
          ))}
        </>
      )}

      {tab === 'ingest' && (
        <>
          <Card>
            <div className="row"><span className="title">Catalog Sync</span><Button variant="add" onClick={runIngest}>Sync</Button></div>
            {ingestMsg && <Badge tone="ok">{ingestMsg}</Badge>}
          </Card>
          <div className="sec-label"><span>Review Queue</span><span>{pendingCount} pending</span></div>
          {reviewItems.map((item) => (
            <Card key={item.id}>
              <div className="row"><span className="title">"{item.rawName}"</span><Badge tone={item.status === 'pending' ? 'warn' : 'ok'}>{item.status}</Badge></div>
              <div className="sub">→ {item.suggestedLabel}</div>
              {item.status === 'pending' && (
                <div className="row">
                  <Button variant="add" style={{ flex: 1 }} onClick={() => resolveReview(item.id, 'approved')}>Approve</Button>
                  <Button variant="outline" style={{ flex: 1 }} onClick={() => resolveReview(item.id, 'rejected')}>Reject</Button>
                </div>
              )}
            </Card>
          ))}
        </>
      )}

      {tab === 'eval' && evalStats && (
        <div className="metrics">
          <div className="metric"><div className="sub">Recall@5</div><div className="metric-val">{(evalStats.recallAt5 * 100).toFixed(1)}%</div></div>
          <div className="metric"><div className="sub">Precision@5</div><div className="metric-val">{(evalStats.precisionAt5 * 100).toFixed(1)}%</div></div>
          <div className="metric"><div className="sub">Wrong Brand</div><div className="metric-val">{(evalStats.wrongBrandRate * 100).toFixed(1)}%</div></div>
          <div className="metric"><div className="sub">Grounded</div><div className="metric-val">{(evalStats.groundedRate * 100).toFixed(1)}%</div></div>
        </div>
      )}
    </>
  );
}
