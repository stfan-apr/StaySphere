import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { toast } from '../../lib/toastBus';
import { Badge, Button, Card, Modal, PageHeader, SkeletonGrid, statusTone } from '../../components/ui/Primitives';

export function AdminStudentsPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-students'],
    queryFn: () => apiRequest('/admin/students'),
  });
  const { data: blocksData } = useQuery({
    queryKey: ['admin-blocks'],
    queryFn: () => apiRequest('/admin/blocks'),
  });

  const assignRoom = useMutation({
    mutationFn: ({ userId, roomId }: { userId: string; roomId: string | null }) =>
      apiRequest(`/admin/students/${userId}/room`, { method: 'PATCH', json: { roomId } }),
    onSuccess: () => {
      toast.success('Room assignment updated');
      qc.invalidateQueries({ queryKey: ['admin-students'] });
    },
  });

  const allRooms = (blocksData?.blocks ?? []).flatMap((b: any) =>
    b.floors.flatMap((f: any) => f.rooms.map((r: any) => ({ id: r.id, label: `${b.code} · ${r.roomNumber}` }))),
  );

  const students = (data?.students ?? []).filter(
    (s: any) =>
      !search ||
      s.fullName.toLowerCase().includes(search.toLowerCase()) ||
      s.email.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Students & Residents"
        description="Manage resident directory, academic profiles, and hostel room assignments."
        actions={
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter residents..."
            className="rounded-xl border border-border bg-white px-3.5 py-2 text-xs outline-none focus:border-accent"
          />
        }
      />
      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : (
        <Card className="p-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="py-2 pr-4">Resident</th>
                <th className="py-2 pr-4">Student Code</th>
                <th className="py-2 pr-4">Department</th>
                <th className="py-2 pr-4">Assigned Room</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {students.map((s: any) => (
                <tr key={s.id}>
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-charcoal">{s.fullName}</p>
                    <p className="text-[11px] text-muted">{s.email}</p>
                  </td>
                  <td className="py-3 pr-4 font-mono">{s.studentProfile?.studentCode}</td>
                  <td className="py-3 pr-4 text-muted">{s.studentProfile?.department} (Yr {s.studentProfile?.yearOfStudy})</td>
                  <td className="py-3 pr-4">
                    <select
                      value={s.studentProfile?.roomId || ''}
                      onChange={(e) => assignRoom.mutate({ userId: s.id, roomId: e.target.value || null })}
                      className="rounded-lg border border-border bg-ivory px-2.5 py-1 text-xs"
                    >
                      <option value="">Unassigned</option>
                      {allRooms.map((r: any) => (
                        <option key={r.id} value={r.id}>{r.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3"><Badge tone={s.isActive ? 'success' : 'danger'}>{s.isActive ? 'ACTIVE' : 'INACTIVE'}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

export function AdminBlocksPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [wing, setWing] = useState('');
  const [totalFloors, setTotalFloors] = useState(3);
  const [wardenName, setWardenName] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-blocks'],
    queryFn: () => apiRequest('/admin/blocks'),
  });

  const createBlock = useMutation({
    mutationFn: () => apiRequest('/admin/blocks', { method: 'POST', json: { name, code, wing, totalFloors, wardenName } }),
    onSuccess: () => {
      toast.success('Hostel block added');
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['admin-blocks'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Hostel Blocks & Floors"
        description="Inspect residential block hierarchy, room capacities, and current occupancy."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Block</Button>}
      />
      {isLoading ? (
        <SkeletonGrid count={2} />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {(data?.blocks ?? []).map((b: any) => (
            <Card key={b.id} className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <Badge tone="accent">{b.code}</Badge>
                  <h2 className="mt-2 font-display text-lg font-bold text-charcoal">{b.name}</h2>
                  <p className="text-xs text-muted">{b.wing} · Warden: {b.wardenName}</p>
                </div>
                <span className="text-xs font-semibold text-muted">{b.floors.length} floors</span>
              </div>
              <div className="mt-4 space-y-3">
                {b.floors.map((f: any) => (
                  <div key={f.id} className="rounded-xl border border-border bg-ivory/60 p-3">
                    <p className="text-xs font-bold text-charcoal mb-2">{f.label}</p>
                    <div className="flex flex-wrap gap-2">
                      {f.rooms.map((r: any) => (
                        <div key={r.id} className="rounded-lg border border-border bg-white px-2.5 py-1.5 text-[11px]">
                          <span className="font-semibold">{r.roomNumber}</span>
                          <span className="ml-1.5 text-muted">({r.residents.length}/{r.capacity})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Create Hostel Block">
        <div className="space-y-3">
          <input placeholder="Block Name (e.g., Oak Crest Block)" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Code (BLK-C)" value={code} onChange={(e) => setCode(e.target.value)} className="rounded-xl border border-border px-3 py-2 text-sm" />
            <input type="number" placeholder="Floors" value={totalFloors} onChange={(e) => setTotalFloors(Number(e.target.value))} className="rounded-xl border border-border px-3 py-2 text-sm" />
          </div>
          <input placeholder="Wing" value={wing} onChange={(e) => setWing(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <input placeholder="Warden Name" value={wardenName} onChange={(e) => setWardenName(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => createBlock.mutate()}>Create Block</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function AdminFacilitiesPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('STUDY_ROOM');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [capacity, setCapacity] = useState(8);

  const { data, isLoading } = useQuery({
    queryKey: ['facilities'],
    queryFn: () => apiRequest('/facilities'),
  });

  const createFac = useMutation({
    mutationFn: () => apiRequest('/facilities', { method: 'POST', json: { name, category, location, description, capacity } }),
    onSuccess: () => {
      toast.success('Facility created');
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['facilities'] });
    },
  });

  const toggleStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/facilities/${id}`, { method: 'PATCH', json: { status } }),
    onSuccess: () => {
      toast.info('Facility status updated');
      qc.invalidateQueries({ queryKey: ['facilities'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Facilities Configuration"
        description="Add hostel facilities, toggle maintenance windows, and monitor weekly utilization."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Facility</Button>}
      />
      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(data?.facilities ?? []).map((f: any) => (
            <Card key={f.id} className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex justify-between items-start">
                  <h3 className="font-display text-base font-bold text-charcoal">{f.name}</h3>
                  <Badge tone={statusTone(f.status)}>{f.status}</Badge>
                </div>
                <p className="text-xs text-muted mt-1">{f.location} · Cap {f.capacity} · Utilization {f.utilizationPct}%</p>
              </div>
              <div className="mt-4 flex gap-2 pt-3 border-t border-border">
                <Button size="sm" variant="secondary" onClick={() => toggleStatus.mutate({ id: f.id, status: f.status === 'AVAILABLE' ? 'MAINTENANCE' : 'AVAILABLE' })}>
                  {f.status === 'AVAILABLE' ? 'Set Maintenance' : 'Set Available'}
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Add Hostel Facility">
        <div className="space-y-3">
          <input placeholder="Facility name" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-border px-3 py-2 text-sm">
              {['STUDY_ROOM', 'GYM', 'SPORTS', 'COMMON_ROOM', 'INDOOR_GAMES', 'OTHER'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input type="number" placeholder="Capacity" value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="rounded-xl border border-border px-3 py-2 text-sm" />
          </div>
          <input placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <textarea rows={2} placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-border p-3 text-sm" />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => createFac.mutate()}>Save Facility</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function AdminLaundryPage({ mode = 'MACHINES' }: { mode?: 'MACHINES' | 'QUEUES' }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [blockId, setBlockId] = useState('');
  const [location, setLocation] = useState('');
  const [cycleMinutes, setCycleMinutes] = useState(45);

  const { data, isLoading } = useQuery({
    queryKey: ['laundry-machines'],
    queryFn: () => apiRequest('/laundry/machines'),
  });
  const { data: blocksData } = useQuery({
    queryKey: ['admin-blocks'],
    queryFn: () => apiRequest('/admin/blocks'),
  });

  const updateMachine = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/laundry/machines/${id}`, { method: 'PATCH', json: { status } }),
    onSuccess: () => {
      toast.success('Machine updated');
      qc.invalidateQueries({ queryKey: ['laundry-machines'] });
    },
  });

  const queueAction = useMutation({
    mutationFn: ({ entryId, action }: { entryId: string; action: 'COMPLETED' | 'NO_SHOW' | 'REMOVED_BY_ADMIN' }) =>
      apiRequest(`/laundry/entries/${entryId}/admin-action`, { method: 'POST', json: { action } }),
    onSuccess: () => {
      toast.info('Queue updated & next resident promoted');
      qc.invalidateQueries({ queryKey: ['laundry-machines'] });
    },
  });

  const createMachine = useMutation({
    mutationFn: () =>
      apiRequest('/laundry/machines', {
        method: 'POST',
        json: { name, blockId: blockId || blocksData?.blocks?.[0]?.id, location, cycleMinutes },
      }),
    onSuccess: () => {
      toast.success('Washing machine added');
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['laundry-machines'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={mode === 'QUEUES' ? 'Laundry Queue Moderation' : 'Washing Machines Management'}
        description="Control machine availability, washing cycle lengths, and enforce FairQueue no-show / completion rules."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Machine</Button>}
      />
      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {(data?.machines ?? []).map((m: any) => (
            <Card key={m.id} className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display text-base font-bold text-charcoal">{m.name}</h3>
                  <p className="text-xs text-muted">{m.blockName} · {m.cycleMinutes}m cycle · {m.graceMinutes}m grace</p>
                </div>
                <select
                  value={m.status}
                  onChange={(e) => updateMachine.mutate({ id: m.id, status: e.target.value })}
                  className="rounded-lg border border-border bg-ivory px-2.5 py-1 text-xs font-semibold"
                >
                  {['AVAILABLE', 'IN_USE', 'MAINTENANCE', 'OUT_OF_ORDER'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="mt-4 space-y-2">
                {m.queue.length === 0 ? (
                  <p className="text-xs text-muted">Queue empty.</p>
                ) : (
                  m.queue.map((q: any) => (
                    <div key={q.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-ivory/60 px-3 py-2 text-xs">
                      <span>
                        <strong>#{q.position}</strong> {q.residentName} ({q.status})
                      </span>
                      <div className="flex gap-1.5">
                        <Button size="sm" variant="secondary" onClick={() => queueAction.mutate({ entryId: q.id, action: 'COMPLETED' })}>Complete</Button>
                        <Button size="sm" variant="ghost" onClick={() => queueAction.mutate({ entryId: q.id, action: 'NO_SHOW' })}>No-Show</Button>
                        <Button size="sm" variant="danger" onClick={() => queueAction.mutate({ entryId: q.id, action: 'REMOVED_BY_ADMIN' })}>Remove</Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
      <Modal open={open} onClose={() => setOpen(false)} title="Add Washing Machine">
        <div className="space-y-3">
          <input placeholder="Machine Name" value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <select value={blockId} onChange={(e) => setBlockId(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm">
            {(blocksData?.blocks ?? []).map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <input placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <input type="number" placeholder="Cycle minutes" value={cycleMinutes} onChange={(e) => setCycleMinutes(Number(e.target.value))} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => createMachine.mutate()}>Add Machine</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function AdminResourcesPage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['shared-resources'],
    queryFn: () => apiRequest('/resources'),
  });

  const updateRes = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/resources/${id}`, { method: 'PATCH', json: { status } }),
    onSuccess: () => {
      toast.success('Resource status updated');
      qc.invalidateQueries({ queryKey: ['shared-resources'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Shared Resources Administration" description="Manage status and servicing records for shared hostel appliances and equipment." />
      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(data?.resources ?? []).map((r: any) => (
            <Card key={r.id} className="p-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-base font-bold text-charcoal">{r.name}</h3>
                <p className="text-xs text-muted">{r.block?.code} · {r.location}</p>
              </div>
              <select
                value={r.status}
                onChange={(e) => updateRes.mutate({ id: r.id, status: e.target.value })}
                className="rounded-xl border border-border bg-ivory px-3 py-1.5 text-xs font-semibold"
              >
                {['OPERATIONAL', 'BUSY', 'MAINTENANCE', 'OUT_OF_ORDER'].map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
