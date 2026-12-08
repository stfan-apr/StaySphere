import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Package, CheckCircle2, Boxes, AlertTriangle, Wrench } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { toast } from '../../lib/toastBus';
import { Badge, Button, Card, EmptyState, Modal, SkeletonGrid, statusTone } from '../../components/ui/Primitives';
import { CozyModuleBanner } from '../../components/ui/BrandAssets';

export function ParcelsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['parcels'],
    queryFn: () => apiRequest('/parcels'),
  });

  const confirmMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/parcels/${id}/confirm-collection`, { method: 'POST' }),
    onSuccess: () => {
      toast.success('Parcel collection confirmed!');
      qc.invalidateQueries({ queryKey: ['parcels'] });
    },
  });

  const parcels = data?.parcels ?? [];
  const pending = parcels.filter((p: any) => p.status !== 'COLLECTED');
  const history = parcels.filter((p: any) => p.status === 'COLLECTED');

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="amber"
        eyebrow="Gatehouse Deliveries"
        title="Parcel Tracker"
        description="Know the moment a package lands at the gatehouse, grab its shelf code, and confirm collection."
        icon={<Package className="h-6 w-6" />}
      />

      {isLoading ? (
        <SkeletonGrid count={2} />
      ) : (
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-base font-bold text-charcoal mb-3">Awaiting Pickup ({pending.length})</h2>
            {pending.length === 0 ? (
              <EmptyState
                icon={<Package className="h-6 w-6" />}
                title="No incoming parcels waiting"
                description="When a courier drops off a parcel at the hostel reception, it will appear here with its shelf code."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {pending.map((p: any) => (
                  <Card key={p.id} className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-semibold text-accent">{p.trackingCode}</span>
                        <h3 className="mt-0.5 font-display text-base font-bold text-charcoal">{p.courier}</h3>
                        <p className="text-xs text-muted">{p.description}</p>
                      </div>
                      <Badge tone={statusTone(p.status)}>{p.status.replace(/_/g, ' ')}</Badge>
                    </div>
                    <div className="mt-4 flex items-center justify-between rounded-xl bg-ivory px-3.5 py-2.5 text-xs">
                      <span className="font-medium text-charcoal">Shelf: {p.shelfLocation}</span>
                      <Button size="sm" onClick={() => confirmMutation.mutate(p.id)}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Confirm Collected
                      </Button>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>

          <Card className="p-6">
            <h2 className="font-display text-base font-bold text-charcoal mb-4">Collection History</h2>
            {history.length === 0 ? (
              <p className="text-xs text-muted">No collected parcels yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-muted">
                      <th className="py-2 pr-4">Tracking</th>
                      <th className="py-2 pr-4">Courier</th>
                      <th className="py-2 pr-4">Description</th>
                      <th className="py-2">Collected At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {history.map((p: any) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-4 font-mono font-semibold">{p.trackingCode}</td>
                        <td className="py-2.5 pr-4">{p.courier}</td>
                        <td className="py-2.5 pr-4 text-muted">{p.description}</td>
                        <td className="py-2.5 text-muted">{p.collectedAt ? new Date(p.collectedAt).toLocaleString() : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}

export function ResourcesPage() {
  const [filter, setFilter] = useState('ALL');
  const [issueResource, setIssueResource] = useState<any | null>(null);
  const [desc, setDesc] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['shared-resources'],
    queryFn: () => apiRequest('/resources'),
  });

  const reportMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/resources/${issueResource.id}/report-issue`, {
        method: 'POST',
        json: { description: desc },
      }),
    onSuccess: () => {
      toast.success('Issue reported via HostelPulse');
      setIssueResource(null);
      setDesc('');
    },
    onError: (err: any) => toast.error('Failed to report issue', err.message),
  });

  const categories = ['ALL', 'REFRIGERATOR', 'WATER_DISPENSER', 'IRONING_STATION', 'EQUIPMENT'];
  const items = (data?.resources ?? []).filter((r: any) => filter === 'ALL' || r.category === filter);

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="sage"
        eyebrow="Shared Essentials"
        title="Shared Resource Tracker"
        description="Live status and neighborly etiquette for floor refrigerators, RO dispensers, and ironing stations."
        icon={<Boxes className="h-6 w-6" />}
      />

      <div className="flex flex-wrap gap-1.5">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setFilter(c)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
              filter === c ? 'bg-charcoal text-white' : 'border border-border bg-white text-muted hover:text-charcoal'
            }`}
          >
            {c.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {isLoading ? (
        <SkeletonGrid count={4} />
      ) : items.length === 0 ? (
        <EmptyState icon={<Boxes className="h-6 w-6" />} title="No resources match filter" description="Select another category." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((r: any) => (
            <Card key={r.id} hover className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                      {r.category.replace(/_/g, ' ')}
                    </span>
                    <h3 className="mt-0.5 font-display text-base font-bold text-charcoal">{r.name}</h3>
                    <p className="text-xs text-muted">{r.block?.code} · {r.location}</p>
                  </div>
                  <Badge tone={statusTone(r.status)}>{r.status.replace(/_/g, ' ')}</Badge>
                </div>
                <div className="mt-4 rounded-xl bg-ivory p-3 text-xs leading-relaxed text-charcoal/85">
                  <span className="font-semibold block mb-0.5 text-charcoal">Usage Rules</span>
                  {r.usageRules}
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between pt-3 border-t border-border text-[11px] text-muted">
                <span>Serviced {new Date(r.lastServicedAt).toLocaleDateString()}</span>
                <Button size="sm" variant="ghost" onClick={() => setIssueResource(r)}>
                  <AlertTriangle className="h-3.5 w-3.5 text-warning" /> Report Issue
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={!!issueResource}
        onClose={() => setIssueResource(null)}
        title={`Report Issue — ${issueResource?.name}`}
      >
        <div className="space-y-4">
          <textarea
            rows={3}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Describe the malfunction or hygiene concern..."
            className="w-full rounded-xl border border-border p-3 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setIssueResource(null)}>Cancel</Button>
            <Button disabled={desc.trim().length < 5} onClick={() => reportMutation.mutate()}>
              <Wrench className="h-3.5 w-3.5" /> Submit Report
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
