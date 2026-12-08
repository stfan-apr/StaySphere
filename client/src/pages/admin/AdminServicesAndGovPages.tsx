import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Download, Siren } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { toast } from '../../lib/toastBus';
import { Badge, Button, Card, Modal, PageHeader, SkeletonGrid, statusTone } from '../../components/ui/Primitives';

export function AdminMessPage() {
  const qc = useQueryClient();
  const [dayOfWeek, setDayOfWeek] = useState('MONDAY');
  const [mealType, setMealType] = useState('LUNCH');
  const [itemsText, setItemsText] = useState('Jeera Rice, Dal Tadka, Mix Veg, Roti');
  const [caloriesEst, setCaloriesEst] = useState(720);

  const { data: analytics, isLoading } = useQuery({
    queryKey: ['admin-mess-analytics'],
    queryFn: () => apiRequest('/mess/analytics'),
  });

  const saveMenu = useMutation({
    mutationFn: () =>
      apiRequest('/mess/menu', {
        method: 'PUT',
        json: {
          dayOfWeek,
          mealType,
          items: itemsText.split(',').map((s) => s.trim()).filter(Boolean),
          caloriesEst,
          isSpecial: false,
        },
      }),
    onSuccess: () => {
      toast.success('Mess menu updated');
      qc.invalidateQueries({ queryKey: ['mess-menu'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Mess Management & Demand Forecasting" description="Update weekly menus and review privacy-safe aggregate attendance forecasts and plate waste analytics." />
      <div className="rounded-2xl border border-[#C5EBD9] bg-[#F2FAF6] px-4 py-3 text-xs text-[#217A56]">
        {analytics?.privacyNote || 'Individual student attendance is never exposed; aggregate estimates only.'}
      </div>

      {isLoading ? (
        <SkeletonGrid count={4} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-7">
            <h2 className="font-display text-base font-bold mb-4">Meal Demand Estimates (From Historical Attendance)</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {(analytics?.forecasts ?? []).map((f: any) => (
                <div key={f.mealType} className="rounded-xl border border-border bg-ivory/60 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-charcoal">{f.mealType}</span>
                    <Badge tone="warning">Estimate</Badge>
                  </div>
                  <p className="mt-2 font-display text-2xl font-bold text-charcoal tabular-nums">
                    ~{f.estimatedServings} servings
                  </p>
                  <p className="text-xs text-muted">
                    {f.attendanceRatePct}% avg turnout ({f.sampleDays} days sampled)
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex gap-6 text-xs text-muted border-t border-border pt-4">
              <span>Average Rating: <strong className="text-charcoal">{analytics?.avgRating}/5</strong></span>
              <span>Avg Plate Waste: <strong className="text-charcoal">{analytics?.avgWasteGrams}g</strong></span>
            </div>
          </Card>

          <Card className="p-6 lg:col-span-5 space-y-3">
            <h2 className="font-display text-base font-bold">Update Menu Slot</h2>
            <div className="grid grid-cols-2 gap-3">
              <select value={dayOfWeek} onChange={(e) => setDayOfWeek(e.target.value)} className="rounded-xl border border-border px-3 py-2 text-sm">
                {['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'].map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <select value={mealType} onChange={(e) => setMealType(e.target.value)} className="rounded-xl border border-border px-3 py-2 text-sm">
                {['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'].map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <textarea rows={3} value={itemsText} onChange={(e) => setItemsText(e.target.value)} placeholder="Comma-separated dishes" className="w-full rounded-xl border border-border p-3 text-sm" />
            <input type="number" value={caloriesEst} onChange={(e) => setCaloriesEst(Number(e.target.value))} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
            <Button onClick={() => saveMenu.mutate()}>Save Menu</Button>
          </Card>
        </div>
      )}
    </div>
  );
}

export function AdminNoticesPage({ emergencyMode = false }: { emergencyMode?: boolean }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState(emergencyMode ? 'EMERGENCY' : 'IMPORTANT');
  const [priority, setPriority] = useState(emergencyMode ? 'CRITICAL' : 'NORMAL');
  const [targetScope, setTargetScope] = useState('ALL');
  const [requiresAck, setRequiresAck] = useState(emergencyMode);

  const { data } = useQuery({ queryKey: ['notices'], queryFn: () => apiRequest('/notices') });

  const publishMutation = useMutation({
    mutationFn: () =>
      apiRequest('/notices', {
        method: 'POST',
        json: {
          title,
          body,
          category: emergencyMode ? 'EMERGENCY' : category,
          priority: emergencyMode ? 'CRITICAL' : priority,
          targetScope,
          requiresAck: emergencyMode ? true : requiresAck,
          isEmergency: emergencyMode,
        },
      }),
    onSuccess: () => {
      toast.success(emergencyMode ? 'Emergency announcement broadcast!' : 'Notice published');
      setTitle('');
      setBody('');
      qc.invalidateQueries({ queryKey: ['notices'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title={emergencyMode ? 'Emergency Announcements' : 'Notices & Circulars Management'}
        description={
          emergencyMode
            ? 'Broadcast urgent safety alerts with mandatory resident acknowledgement and audit logging.'
            : 'Publish targeted circulars for all residents, specific blocks, floors, or rooms.'
        }
      />

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-5 space-y-3">
          <h2 className="font-display text-base font-bold flex items-center gap-2">
            {emergencyMode && <Siren className="h-4 w-4 text-danger" />}
            {emergencyMode ? 'Publish Emergency Alert' : 'Publish New Notice'}
          </h2>
          <input placeholder="Notice title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          {!emergencyMode && (
            <div className="grid grid-cols-2 gap-3">
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-border px-3 py-2 text-sm">
                {['IMPORTANT', 'GENERAL', 'ACADEMIC', 'HOSTEL', 'MAINTENANCE', 'EVENT'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={priority} onChange={(e) => setPriority(e.target.value)} className="rounded-xl border border-border px-3 py-2 text-sm">
                {['LOW', 'NORMAL', 'HIGH', 'CRITICAL'].map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
          )}
          <select value={targetScope} onChange={(e) => setTargetScope(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm">
            {['ALL', 'BLOCK', 'FLOOR', 'ROOM'].map((s) => <option key={s} value={s}>Target: {s}</option>)}
          </select>
          <textarea rows={4} placeholder="Announcement message..." value={body} onChange={(e) => setBody(e.target.value)} className="w-full rounded-xl border border-border p-3 text-sm" />
          {!emergencyMode && (
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={requiresAck} onChange={(e) => setRequiresAck(e.target.checked)} className="accent-[#FF7138]" />
              Require student acknowledgement
            </label>
          )}
          <Button
            variant={emergencyMode ? 'danger' : 'primary'}
            disabled={title.length < 3 || body.length < 6}
            onClick={() => publishMutation.mutate()}
          >
            {emergencyMode ? 'Broadcast Emergency Alert' : 'Publish Notice'}
          </Button>
        </Card>

        <Card className="p-6 lg:col-span-7 space-y-3">
          <h2 className="font-display text-base font-bold">Published Notices</h2>
          {(data?.notices ?? []).map((n: any) => (
            <div key={n.id} className="rounded-xl border border-border p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge tone={statusTone(n.priority)}>{n.category}</Badge>
                  <span className="font-bold text-charcoal">{n.title}</span>
                </div>
                {n.requiresAck && <span className="text-muted tabular-nums">{n.ackCount} acks</span>}
              </div>
              <p className="mt-1 text-muted">{n.body}</p>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

export function AdminLostFoundPage() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['lost-found'], queryFn: () => apiRequest('/lost-found') });

  const reviewClaim = useMutation({
    mutationFn: ({ claimId, status }: { claimId: string; status: 'VERIFIED' | 'REJECTED' }) =>
      apiRequest(`/lost-found/claims/${claimId}`, { method: 'PATCH', json: { status } }),
    onSuccess: () => {
      toast.success('Claim decision recorded');
      qc.invalidateQueries({ queryKey: ['lost-found'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Lost & Found Moderation" description="Verify ownership claims before releasing found items and moderate listings." />
      <div className="space-y-4">
        {(data?.items ?? []).map((item: any) => (
          <Card key={item.id} className="p-5">
            <div className="flex items-center justify-between">
              <div>
                <Badge tone={item.type === 'LOST' ? 'danger' : 'success'}>{item.type}</Badge>
                <h3 className="mt-1 font-display text-base font-bold">{item.title}</h3>
                <p className="text-xs text-muted">{item.location} · {item.itemDate}</p>
              </div>
              <Badge tone={statusTone(item.status)}>{item.status}</Badge>
            </div>
            {item.claims?.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-border pt-3">
                <p className="text-xs font-semibold text-charcoal">Ownership Claims:</p>
                {item.claims.map((cl: any) => (
                  <div key={cl.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-ivory p-3 text-xs">
                    <div>
                      <strong>{cl.claimant?.fullName}:</strong> {cl.proofDescription}
                    </div>
                    {cl.status === 'PENDING' ? (
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => reviewClaim.mutate({ claimId: cl.id, status: 'VERIFIED' })}>Verify</Button>
                        <Button size="sm" variant="danger" onClick={() => reviewClaim.mutate({ claimId: cl.id, status: 'REJECTED' })}>Reject</Button>
                      </div>
                    ) : (
                      <Badge tone={statusTone(cl.status)}>{cl.status}</Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AdminMarketplacePage() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['marketplace'], queryFn: () => apiRequest('/marketplace') });
  const moderate = useMutation({
    mutationFn: ({ id, moderationStatus }: { id: string; moderationStatus: string }) =>
      apiRequest(`/marketplace/${id}`, { method: 'PATCH', json: { moderationStatus } }),
    onSuccess: () => {
      toast.info('Listing moderation updated');
      qc.invalidateQueries({ queryKey: ['marketplace'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Marketplace Moderation" description="Review student listings to ensure safe campus trading guidelines." />
      <div className="grid gap-4 md:grid-cols-2">
        {(data?.listings ?? []).map((l: any) => (
          <Card key={l.id} className="p-5 flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-bold text-charcoal">{l.title}</h3>
              <p className="text-xs text-muted">{l.listingType} · By {l.seller?.fullName}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={statusTone(l.moderationStatus)}>{l.moderationStatus}</Badge>
              {l.moderationStatus !== 'REMOVED' && (
                <Button size="sm" variant="danger" onClick={() => moderate.mutate({ id: l.id, moderationStatus: 'REMOVED' })}>
                  Remove
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AdminEventsPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('COMMUNITY');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [startTime, setStartTime] = useState(new Date(Date.now() + 86400000).toISOString().slice(0, 16));
  const [endTime, setEndTime] = useState(new Date(Date.now() + 90000000).toISOString().slice(0, 16));

  const { data } = useQuery({ queryKey: ['events'], queryFn: () => apiRequest('/community/events') });
  const createEvent = useMutation({
    mutationFn: () =>
      apiRequest('/community/events', {
        method: 'POST',
        json: { title, category, location, description, startTime: new Date(startTime).toISOString(), endTime: new Date(endTime).toISOString(), capacity: 40 },
      }),
    onSuccess: () => {
      toast.success('Event published');
      setOpen(false);
      qc.invalidateQueries({ queryKey: ['events'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Events & Community Management" description="Schedule official hostel tournaments, cultural gatherings, and peer sessions." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Create Event</Button>} />
      <div className="grid gap-4 md:grid-cols-2">
        {(data?.events ?? []).map((ev: any) => (
          <Card key={ev.id} className="p-5">
            <Badge tone="accent">{ev.category}</Badge>
            <h3 className="mt-2 font-display text-base font-bold text-charcoal">{ev.title}</h3>
            <p className="text-xs text-muted mt-1">{ev.location} · {ev.registrationCount}/{ev.capacity} registered</p>
          </Card>
        ))}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title="Create Hostel Event">
        <div className="space-y-3">
          <input placeholder="Event Title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm">
            {['SPORTS', 'CULTURAL', 'PEER_LEARNING', 'COMMUNITY'].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <input type="datetime-local" value={startTime} onChange={(e) => setStartTime(e.target.value)} className="rounded-xl border border-border px-2 py-1.5 text-xs" />
            <input type="datetime-local" value={endTime} onChange={(e) => setEndTime(e.target.value)} className="rounded-xl border border-border px-2 py-1.5 text-xs" />
          </div>
          <textarea rows={2} placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-border p-3 text-sm" />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => createEvent.mutate()}>Publish Event</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function AdminUtilitiesPage() {
  const qc = useQueryClient();
  const [blockId, setBlockId] = useState('');
  const [utilityType, setUtilityType] = useState('WATER_LITERS');
  const [readingValue, setReadingValue] = useState(42000);
  const [periodLabel, setPeriodLabel] = useState('2026-12');
  const [readingDate, setReadingDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');

  const { data } = useQuery({ queryKey: ['green-overview'], queryFn: () => apiRequest('/green/overview') });
  const recordReading = useMutation({
    mutationFn: () =>
      apiRequest('/green/readings', {
        method: 'POST',
        json: { blockId: blockId || data?.blocks?.[0]?.id, utilityType, readingValue, periodLabel, readingDate, sourceType: 'VERIFIED_MANUAL', notes },
      }),
    onSuccess: () => {
      toast.success('Verified utility reading saved');
      setNotes('');
      qc.invalidateQueries({ queryKey: ['green-overview'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Utility Monitoring (Verified Manual Readings)" description="Record verified block water & electricity meter checks. Clearly distinguishes verified readings from demo baselines." />
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-4 space-y-3">
          <h2 className="font-display text-base font-bold">Log Verified Reading</h2>
          <select value={blockId} onChange={(e) => setBlockId(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm">
            {(data?.blocks ?? []).map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select value={utilityType} onChange={(e) => setUtilityType(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm">
            <option value="WATER_LITERS">Water (Liters)</option>
            <option value="ELECTRICITY_KWH">Electricity (kWh)</option>
          </select>
          <input type="number" value={readingValue} onChange={(e) => setReadingValue(Number(e.target.value))} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <input placeholder="Period (e.g. 2026-12)" value={periodLabel} onChange={(e) => setPeriodLabel(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <input type="date" value={readingDate} onChange={(e) => setReadingDate(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <input placeholder="Verification notes" value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <Button onClick={() => recordReading.mutate()}>Save Verified Reading</Button>
        </Card>
        <Card className="p-6 lg:col-span-8 overflow-x-auto">
          <h2 className="font-display text-base font-bold mb-3">Historical Meter Ledger</h2>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="py-2 pr-3">Block</th>
                <th className="py-2 pr-3">Period</th>
                <th className="py-2 pr-3">Utility</th>
                <th className="py-2 pr-3">Reading</th>
                <th className="py-2">Provenance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {(data?.readings ?? []).map((r: any) => (
                <tr key={r.id}>
                  <td className="py-2.5 pr-3 font-semibold">{r.block?.code}</td>
                  <td className="py-2.5 pr-3">{r.periodLabel}</td>
                  <td className="py-2.5 pr-3">{r.utilityType}</td>
                  <td className="py-2.5 pr-3 tabular-nums font-semibold">{r.readingValue.toLocaleString()} {r.unit}</td>
                  <td className="py-2.5"><Badge tone={r.sourceType === 'VERIFIED_MANUAL' ? 'success' : 'warning'}>{r.sourceType}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  );
}

export function AdminSustainabilityPage() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['green-overview'], queryFn: () => apiRequest('/green/overview') });
  const resolveEco = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/green/eco-reports/${id}`, { method: 'PATCH', json: { status } }),
    onSuccess: () => {
      toast.success('Eco report status updated');
      qc.invalidateQueries({ queryKey: ['green-overview'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Sustainability Management" description="Verify student leak/electricity reports and review block sustainability scoring." />
      <Card className="p-6">
        <h2 className="font-display text-base font-bold mb-3">Student Eco Reports</h2>
        <div className="space-y-2.5">
          {(data?.ecoReports ?? []).map((r: any) => (
            <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3 text-xs">
              <div>
                <p className="font-semibold text-charcoal">{r.category} · {r.location}</p>
                <p className="text-muted">{r.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                {r.status !== 'RESOLVED' && (
                  <Button size="sm" variant="secondary" onClick={() => resolveEco.mutate({ id: r.id, status: 'RESOLVED' })}>
                    Mark Resolved
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function AdminSafetyDirectoryPage() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['safety'], queryFn: () => apiRequest('/safety') });
  const toggleVerify = useMutation({
    mutationFn: ({ id, verified }: { id: string; verified: boolean }) =>
      apiRequest(`/safety/contacts/${id}`, { method: 'PATCH', json: { verified } }),
    onSuccess: () => {
      toast.success('Directory verification updated');
      qc.invalidateQueries({ queryKey: ['safety'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Safety Directory & Concerns" description="Verify campus safety contact channels and respond to safety reports." />
      <div className="grid gap-4 md:grid-cols-2">
        {(data?.contacts ?? []).map((c: any) => (
          <Card key={c.id} className="p-5 flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-bold text-charcoal">{c.roleTitle} · {c.name}</h3>
              <p className="text-xs text-muted mt-1">{c.extensionOrLabel}</p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => toggleVerify.mutate({ id: c.id, verified: !c.verified })}>
              {c.verified ? 'Verified ✓' : 'Verify'}
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AdminReportsPage() {
  const datasets = [
    { key: 'complaints', title: 'Complaints & SLA Report', desc: 'All maintenance tickets, priorities, SLA escalation flags, and dates.' },
    { key: 'bookings', title: 'Facility Bookings Report', desc: 'Reservations across study pods, badminton courts, gym, and lounges.' },
    { key: 'utilities', title: 'Utilities & Sustainability Ledger', desc: 'Water and electricity readings with VERIFIED_MANUAL / DEMO_BASELINE tags.' },
    { key: 'parcels', title: 'Parcel Gatehouse Log', desc: 'Tracking codes, shelf assignments, and collection records.' },
    { key: 'students', title: 'Resident Directory Export', desc: 'Registered students, codes, and academic departments.' },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Reports & CSV Exports" description="Download structured operational CSV reports generated directly from the live database." />
      <div className="grid gap-4 md:grid-cols-2">
        {datasets.map((d) => (
          <Card key={d.key} className="p-5 flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-base font-bold text-charcoal">{d.title}</h3>
              <p className="text-xs text-muted mt-1">{d.desc}</p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => window.open(`/api/admin/export/${d.key}`, '_blank')}>
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AdminAuditLogsPage() {
  const { data, isLoading } = useQuery({ queryKey: ['audit-logs'], queryFn: () => apiRequest('/admin/audit-logs') });

  return (
    <div className="space-y-6">
      <PageHeader title="Administrative Audit Logs" description="Immutable chronological record of administrative actions, logins, exports, and escalations." />
      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : (
        <Card className="p-6 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="py-2 pr-4">Timestamp</th>
                <th className="py-2 pr-4">Actor</th>
                <th className="py-2 pr-4">Action</th>
                <th className="py-2 pr-4">Entity</th>
                <th className="py-2">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/70">
              {(data?.logs ?? []).map((log: any) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-4 text-muted tabular-nums">{new Date(log.createdAt).toLocaleString()}</td>
                  <td className="py-2.5 pr-4 font-semibold">{log.actor?.fullName}</td>
                  <td className="py-2.5 pr-4"><Badge tone="neutral">{log.action}</Badge></td>
                  <td className="py-2.5 pr-4 text-muted">{log.entityType}</td>
                  <td className="py-2.5 font-mono text-[11px] text-muted">{log.detailsJson}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}

export function AdminSettingsPage() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: ['admin-settings'], queryFn: () => apiRequest('/admin/settings') });
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const saveSetting = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) =>
      apiRequest(`/admin/settings/${key}`, { method: 'PUT', json: { value } }),
    onSuccess: () => {
      toast.success('System setting updated');
      qc.invalidateQueries({ queryKey: ['admin-settings'] });
    },
  });

  return (
    <div className="space-y-6">
      <PageHeader title="System Settings" description="Configure operational thresholds such as laundry grace periods and complaint SLA hours." />
      <Card className="p-6 space-y-4">
        {(data?.settings ?? []).map((s: any) => (
          <div key={s.key} className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4 last:border-b-0 last:pb-0">
            <div>
              <p className="font-mono text-xs font-bold text-charcoal">{s.key}</p>
              <p className="text-xs text-muted">{s.description}</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                value={drafts[s.key] ?? s.value}
                onChange={(e) => setDrafts((p) => ({ ...p, [s.key]: e.target.value }))}
                className="w-28 rounded-xl border border-border px-3 py-1.5 text-sm font-semibold tabular-nums"
              />
              <Button size="sm" onClick={() => saveSetting.mutate({ key: s.key, value: drafts[s.key] ?? s.value })}>
                Save
              </Button>
            </div>
          </div>
        ))}
      </Card>
    </div>
  );
}
