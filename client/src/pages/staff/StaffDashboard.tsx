import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Wrench, Package } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { toast } from '../../lib/toastBus';
import { Badge, Button, Card, PageHeader, SkeletonGrid, statusTone } from '../../components/ui/Primitives';

export function StaffDashboard() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['staff-dashboard'],
    queryFn: () => apiRequest('/dashboard/staff'),
  });

  const updateTicket = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/complaints/${id}`, { method: 'PATCH', json: { status, note: `Updated by maintenance staff to ${status}` } }),
    onSuccess: () => {
      toast.success('Ticket status updated');
      qc.invalidateQueries({ queryKey: ['staff-dashboard'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Staff Operations Workbench" description="View assigned maintenance tickets and active parcel desk items." />
      {isLoading ? (
        <SkeletonGrid count={2} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6 space-y-3">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <Wrench className="h-4 w-4 text-accent" /> Assigned Tickets
            </h2>
            {(data?.assignedComplaints ?? []).map((c: any) => (
              <div key={c.id} className="rounded-xl border border-border p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold">{c.ticketNumber}</span>
                  <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                </div>
                <p className="mt-1 font-semibold text-charcoal">{c.title}</p>
                <p className="text-muted">{c.location} · {c.user?.fullName}</p>
                {c.status !== 'RESOLVED' && (
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" variant="secondary" onClick={() => updateTicket.mutate({ id: c.id, status: 'IN_PROGRESS' })}>
                      Start Work
                    </Button>
                    <Button size="sm" onClick={() => updateTicket.mutate({ id: c.id, status: 'RESOLVED' })}>
                      Mark Resolved
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </Card>

          <Card className="p-6 space-y-3">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <Package className="h-4 w-4 text-success" /> Gatehouse Parcels Awaiting Pickup
            </h2>
            {(data?.readyParcels ?? []).map((p: any) => (
              <div key={p.id} className="flex items-center justify-between rounded-xl border border-border p-3 text-xs">
                <div>
                  <p className="font-semibold text-charcoal">{p.trackingCode} · {p.user?.fullName}</p>
                  <p className="text-muted">{p.courier} · {p.shelfLocation}</p>
                </div>
                <Badge tone={statusTone(p.status)}>{p.status}</Badge>
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}
