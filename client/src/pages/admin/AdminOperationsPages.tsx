import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, AlertTriangle } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { toast } from '../../lib/toastBus';
import { Badge, Button, Card, Modal, PageHeader, SkeletonGrid, statusTone } from '../../components/ui/Primitives';

export function AdminBookingsPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: () => apiRequest('/facilities/bookings/list'),
  });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/facilities/bookings/${id}/status`, { method: 'PATCH', json: { status } }),
    onSuccess: () => {
      toast.success('Booking updated');
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Booking Management" description="Approve pending lounge reservations, track completed slots, or resolve conflicts." />
      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : (
        <Card className="p-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="py-2 pr-4">Resident</th>
                <th className="py-2 pr-4">Facility</th>
                <th className="py-2 pr-4">Date & Slot</th>
                <th className="py-2 pr-4">Purpose</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {(data?.bookings ?? []).map((b: any) => (
                <tr key={b.id}>
                  <td className="py-3 pr-4 font-semibold">{b.user?.fullName}</td>
                  <td className="py-3 pr-4">{b.facility?.name}</td>
                  <td className="py-3 pr-4 tabular-nums text-muted">{b.date} · {b.startHour}:00–{b.endHour}:00</td>
                  <td className="py-3 pr-4 text-muted">{b.purpose}</td>
                  <td className="py-3 pr-4"><Badge tone={statusTone(b.status)}>{b.status}</Badge></td>
                  <td className="py-3 text-right space-x-1.5">
                    {b.status === 'PENDING' && (
                      <Button size="sm" onClick={() => updateStatus.mutate({ id: b.id, status: 'CONFIRMED' })}>Approve</Button>
                    )}
                    {(b.status === 'PENDING' || b.status === 'CONFIRMED') && (
                      <Button size="sm" variant="secondary" onClick={() => updateStatus.mutate({ id: b.id, status: 'CANCELLED' })}>Cancel</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

export function AdminComplaintsPage() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<any | null>(null);
  const [status, setStatus] = useState('IN_PROGRESS');
  const [priority, setPriority] = useState('MEDIUM');
  const [assignedStaffId, setAssignedStaffId] = useState('');
  const [internalNotes, setInternalNotes] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['complaints'],
    queryFn: () => apiRequest('/complaints'),
  });
  const { data: staffData } = useQuery({
    queryKey: ['admin-staff'],
    queryFn: () => apiRequest('/admin/staff'),
  });

  const updateMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/complaints/${editing.id}`, {
        method: 'PATCH',
        json: { status, priority, assignedStaffId: assignedStaffId || null, internalNotes },
      }),
    onSuccess: () => {
      toast.success('Ticket updated');
      setEditing(null);
      qc.invalidateQueries({ queryKey: ['complaints'] });
    },
    onError: (err: any) => toast.error('Update failed', err.message),
  });

  const escalateMutation = useMutation({
    mutationFn: () => apiRequest('/complaints/escalate-overdue', { method: 'POST' }),
    onSuccess: (res: any) => {
      toast.info('Overdue Escalation Complete', `${res.escalatedCount} ticket(s) escalated.`);
      qc.invalidateQueries({ queryKey: ['complaints'] });
    },
  });

  const openEditor = (c: any) => {
    setEditing(c);
    setStatus(c.status);
    setPriority(c.priority);
    setAssignedStaffId(c.assignedStaffId || '');
    setInternalNotes(c.internalNotes || '');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Complaint & SLA Operations"
        description="Assign technicians, manage priorities, monitor overdue SLAs, and track resolution performance."
        actions={
          <Button variant="secondary" onClick={() => escalateMutation.mutate()}>
            <AlertTriangle className="h-4 w-4 text-warning" /> Escalate Overdue Tickets
          </Button>
        }
      />

      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : (
        <Card className="p-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="py-2 pr-4">Ticket</th>
                <th className="py-2 pr-4">Resident & Location</th>
                <th className="py-2 pr-4">Priority</th>
                <th className="py-2 pr-4">Assigned Staff</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {(data?.complaints ?? []).map((c: any) => (
                <tr key={c.id}>
                  <td className="py-3 pr-4">
                    <span className="font-mono font-semibold">{c.ticketNumber}</span>
                    <p className="font-semibold text-charcoal">{c.title}</p>
                  </td>
                  <td className="py-3 pr-4 text-muted">
                    {c.user?.fullName}<br />{c.location}
                  </td>
                  <td className="py-3 pr-4"><Badge tone={statusTone(c.priority)}>{c.priority}</Badge></td>
                  <td className="py-3 pr-4 text-muted">{c.assignedStaff?.fullName ?? 'Unassigned'}</td>
                  <td className="py-3 pr-4"><Badge tone={statusTone(c.status)}>{c.status}</Badge></td>
                  <td className="py-3 text-right">
                    <Button size="sm" variant="secondary" onClick={() => openEditor(c)}>Update</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={`Manage ${editing?.ticketNumber}`}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Status</label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm">
                {['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'ESCALATED'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Priority</label>
              <select value={priority} onChange={(e) => setPriority(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm">
                {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Assign Maintenance Staff</label>
            <select value={assignedStaffId} onChange={(e) => setAssignedStaffId(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm">
              <option value="">Unassigned</option>
              {(staffData?.staff ?? []).map((st: any) => (
                <option key={st.id} value={st.id}>{st.fullName} ({st.staffProfile?.specialty})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Internal Notes</label>
            <textarea rows={3} value={internalNotes} onChange={(e) => setInternalNotes(e.target.value)} className="w-full rounded-xl border border-border p-3 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={() => updateMutation.mutate()}>Save Ticket</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function AdminStaffPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-staff'],
    queryFn: () => apiRequest('/admin/staff'),
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Staff Management" description="View campus maintenance & IT technicians, shifts, and assigned ticket workloads." />
      {isLoading ? (
        <SkeletonGrid count={2} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(data?.staff ?? []).map((st: any) => (
            <Card key={st.id} className="p-5">
              <div className="flex items-start justify-between">
                <div>
                  <Badge tone="accent">{st.staffProfile?.specialty}</Badge>
                  <h3 className="mt-2 font-display text-base font-bold text-charcoal">{st.fullName}</h3>
                  <p className="text-xs text-muted">{st.email} · {st.staffProfile?.staffCode}</p>
                </div>
                <span className="text-xs font-semibold text-charcoal tabular-nums">
                  {st.assignedComplaints?.length ?? 0} assigned
                </span>
              </div>
              <p className="mt-3 text-xs text-muted">
                Shift: {st.staffProfile?.shift} · {st.staffProfile?.contactChannel}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminParcelsPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [trackingCode, setTrackingCode] = useState('');
  const [userId, setUserId] = useState('');
  const [courier, setCourier] = useState('');
  const [description, setDescription] = useState('');
  const [shelfLocation, setShelfLocation] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['parcels'],
    queryFn: () => apiRequest('/parcels'),
  });
  const { data: studentsData } = useQuery({
    queryKey: ['admin-students'],
    queryFn: () => apiRequest('/admin/students'),
  });

  const registerMutation = useMutation({
    mutationFn: () =>
      apiRequest('/parcels', {
        method: 'POST',
        json: { trackingCode, userId: userId || studentsData?.students?.[0]?.id, courier, description, shelfLocation },
      }),
    onSuccess: () => {
      toast.success('Parcel registered & resident notified');
      setOpen(false);
      setTrackingCode('');
      setCourier('');
      setDescription('');
      setShelfLocation('');
      qc.invalidateQueries({ queryKey: ['parcels'] });
    },
    onError: (err: any) => toast.error('Registration failed', err.message),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/parcels/${id}/status`, { method: 'PATCH', json: { status } }),
    onSuccess: () => {
      toast.info('Parcel status updated');
      qc.invalidateQueries({ queryKey: ['parcels'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Parcel Desk Management"
        description="Log incoming student deliveries, assign gatehouse shelf locations, and record handovers."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Register Parcel</Button>}
      />
      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : (
        <Card className="p-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="py-2 pr-4">Tracking</th>
                <th className="py-2 pr-4">Resident</th>
                <th className="py-2 pr-4">Courier & Item</th>
                <th className="py-2 pr-4">Shelf</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {(data?.parcels ?? []).map((p: any) => (
                <tr key={p.id}>
                  <td className="py-3 pr-4 font-mono font-semibold">{p.trackingCode}</td>
                  <td className="py-3 pr-4 font-semibold">{p.user?.fullName}</td>
                  <td className="py-3 pr-4 text-muted">{p.courier} · {p.description}</td>
                  <td className="py-3 pr-4">{p.shelfLocation}</td>
                  <td className="py-3">
                    <select
                      value={p.status}
                      onChange={(e) => statusMutation.mutate({ id: p.id, status: e.target.value })}
                      className="rounded-lg border border-border bg-ivory px-2.5 py-1 text-xs font-semibold"
                    >
                      {['ARRIVED', 'NOTIFIED', 'READY_FOR_PICKUP', 'COLLECTED'].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Register Incoming Parcel">
        <div className="space-y-3">
          <input placeholder="Tracking Code (e.g., PKG-99104)" value={trackingCode} onChange={(e) => setTrackingCode(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <select value={userId} onChange={(e) => setUserId(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm">
            {(studentsData?.students ?? []).map((s: any) => <option key={s.id} value={s.id}>{s.fullName} ({s.studentProfile?.studentCode})</option>)}
          </select>
          <input placeholder="Courier (BlueDart, Amazon...)" value={courier} onChange={(e) => setCourier(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <input placeholder="Item description" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <input placeholder="Shelf location (Rack A, Shelf 2)" value={shelfLocation} onChange={(e) => setShelfLocation(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => registerMutation.mutate()}>Register & Notify</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
