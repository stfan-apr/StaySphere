import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Leaf, Droplets, Zap, ShieldAlert, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { apiRequest } from '../../lib/api';
import { toast } from '../../lib/toastBus';
import { Badge, Button, Card, Modal, SkeletonGrid, statusTone } from '../../components/ui/Primitives';
import { CozyModuleBanner } from '../../components/ui/BrandAssets';

export function GreenHostelPage() {
  const qc = useQueryClient();
  const [reportOpen, setReportOpen] = useState(false);
  const [category, setCategory] = useState('LEAKING_TAP');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['green-overview'],
    queryFn: () => apiRequest('/green/overview'),
  });

  const joinChallenge = useMutation({
    mutationFn: (id: string) => apiRequest(`/green/challenges/${id}/join`, { method: 'POST' }),
    onSuccess: () => {
      toast.success('Challenge pledge joined!');
      qc.invalidateQueries({ queryKey: ['green-overview'] });
    },
  });

  const submitEcoReport = useMutation({
    mutationFn: () => apiRequest('/green/eco-reports', { method: 'POST', json: { category, location, description } }),
    onSuccess: () => {
      toast.success('Eco report logged', 'Thank you for helping reduce hostel resource waste.');
      setReportOpen(false);
      setLocation('');
      setDescription('');
      qc.invalidateQueries({ queryKey: ['green-overview'] });
    },
  });

  const readings = data?.readings ?? [];
  const waterChartData = (data?.blocks ?? []).map((b: any) => ({
    block: b.code,
    BaselineDemo: readings.find((r: any) => r.blockId === b.id && r.utilityType === 'WATER_LITERS' && r.sourceType === 'DEMO_BASELINE')?.readingValue ?? 0,
    VerifiedManual: readings.find((r: any) => r.blockId === b.id && r.utilityType === 'WATER_LITERS' && r.sourceType === 'VERIFIED_MANUAL')?.readingValue ?? 0,
  }));

  const elecChartData = (data?.blocks ?? []).map((b: any) => ({
    block: b.code,
    BaselineDemo: readings.find((r: any) => r.blockId === b.id && r.utilityType === 'ELECTRICITY_KWH' && r.sourceType === 'DEMO_BASELINE')?.readingValue ?? 0,
    VerifiedManual: readings.find((r: any) => r.blockId === b.id && r.utilityType === 'ELECTRICITY_KWH' && r.sourceType === 'VERIFIED_MANUAL')?.readingValue ?? 0,
  }));

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="sage"
        eyebrow="Eco Living"
        title="GreenHostel — Sustainability Hub"
        description="Celebrate conservation wins, monitor verified utility meters, and keep our campus greener together."
        icon={<Leaf className="h-6 w-6" />}
        actions={
          <Button onClick={() => setReportOpen(true)}>
            <AlertTriangle className="h-4 w-4" /> Report Waste / Leak
          </Button>
        }
      />

      <div className="rounded-2xl border border-[#C5EBD9] bg-[#F2FAF6] px-4 py-3 text-xs text-[#217A56]">
        <strong>Data Provenance:</strong> {data?.dataIntegrityNote}
      </div>

      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : (
        <>
          {/* Sustainability Score & Formula */}
          <Card className="p-6">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#E9F7F1] text-success">
                  <Leaf className="h-8 w-8" />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">Hostel Sustainability Score</p>
                  <p className="font-display text-4xl font-bold text-charcoal tabular-nums">
                    {data?.scoreBreakdown?.score ?? 0} <span className="text-lg font-normal text-muted">/ 100</span>
                  </p>
                </div>
              </div>
              <div className="max-w-xl rounded-xl border border-border bg-ivory p-3.5 text-xs text-muted">
                <span className="font-semibold text-charcoal block mb-1">Transparent Scoring Formula</span>
                <code className="text-[11px]">{data?.scoreBreakdown?.formulaDescription}</code>
              </div>
            </div>
          </Card>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Droplets className="h-4 w-4 text-accent" />
                <h2 className="font-display text-base font-bold text-charcoal">Water Consumption (Liters)</h2>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={waterChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAE8E2" />
                    <XAxis dataKey="block" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="BaselineDemo" name="Demo Baseline" fill="#DFDDD6" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="VerifiedManual" name="Verified Manual" fill="#2E9B70" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Zap className="h-4 w-4 text-warning" />
                <h2 className="font-display text-base font-bold text-charcoal">Electricity Consumption (kWh)</h2>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={elecChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAE8E2" />
                    <XAxis dataKey="block" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="BaselineDemo" name="Demo Baseline" fill="#DFDDD6" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="VerifiedManual" name="Verified Manual" fill="#FF7138" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Challenges & Eco Reports */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <h2 className="font-display text-base font-bold text-charcoal mb-4">Conservation Challenges</h2>
              <div className="space-y-3">
                {(data?.challenges ?? []).map((c: any) => (
                  <div key={c.id} className="rounded-xl border border-border p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-charcoal">{c.title}</h3>
                        <p className="mt-1 text-xs text-muted">{c.description}</p>
                        <p className="mt-2 text-[11px] text-muted">
                          Target: {c.targetMetric} · +{c.pointsReward} eco pts · {c.participantCount} joined
                        </p>
                      </div>
                      {c.joinedByMe ? (
                        <Badge tone="success"><CheckCircle2 className="h-3 w-3" /> Joined</Badge>
                      ) : (
                        <Button size="sm" onClick={() => joinChallenge.mutate(c.id)}>Join</Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="font-display text-base font-bold text-charcoal mb-4">Recent Student Eco Reports</h2>
              <div className="space-y-2.5">
                {(data?.ecoReports ?? []).map((r: any) => (
                  <div key={r.id} className="flex items-start justify-between rounded-xl border border-border bg-ivory/50 p-3.5 text-xs">
                    <div>
                      <p className="font-semibold text-charcoal">{r.category.replace(/_/g, ' ')} · {r.location}</p>
                      <p className="mt-0.5 text-muted">{r.description}</p>
                    </div>
                    <Badge tone={statusTone(r.status)}>{r.status}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report Water or Electricity Waste">
        <div className="space-y-3">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm">
            <option value="LEAKING_TAP">Leaking Tap</option>
            <option value="OVERFLOWING_TANK">Overflowing Tank</option>
            <option value="FAULTY_LIGHT_FAN">Faulty Light / Fan</option>
            <option value="ELECTRICITY_WASTE">Unnecessary Electricity Usage</option>
          </select>
          <input placeholder="Location (e.g., Block A Floor 2)" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <textarea rows={3} placeholder="Details..." value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-border p-3 text-sm" />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setReportOpen(false)}>Cancel</Button>
            <Button disabled={location.length < 2 || description.length < 5} onClick={() => submitEcoReport.mutate()}>Submit Report</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function SafetyPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [severity, setSeverity] = useState('MEDIUM');
  const [description, setDescription] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['safety'],
    queryFn: () => apiRequest('/safety'),
  });

  const reportMutation = useMutation({
    mutationFn: () => apiRequest('/safety/concerns', { method: 'POST', json: { title, location, severity, description } }),
    onSuccess: () => {
      toast.success('Safety concern submitted to Warden & Security');
      setOpen(false);
      setTitle('');
      setLocation('');
      setDescription('');
      qc.invalidateQueries({ queryKey: ['safety'] });
    },
  });

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="terracotta"
        eyebrow="Verified Campus Support"
        title="Safety & Emergency Directory"
        description="Quick access to verified warden desks, 24/7 security extensions, and non-urgent safety concern logging."
        icon={<ShieldAlert className="h-6 w-6" />}
        actions={
          <Button variant="danger" onClick={() => setOpen(true)}>
            <ShieldAlert className="h-4 w-4" /> Report Safety Concern
          </Button>
        }
      />

      <div className="rounded-2xl border border-[#F4C8C6] bg-[#FCECEB] px-5 py-4 text-xs font-medium text-[#9A2E2B]">
        <strong>Important Notice:</strong> {data?.disclaimer}
      </div>

      {isLoading ? (
        <SkeletonGrid count={4} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(data?.contacts ?? []).map((c: any) => (
            <Card key={c.id} className="p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">{c.roleTitle}</span>
                  <h3 className="mt-0.5 font-display text-base font-bold text-charcoal">{c.name}</h3>
                </div>
                <Badge tone={c.verified ? 'success' : 'warning'}>{c.verified ? 'Verified' : 'Pending'}</Badge>
              </div>
              <p className="mt-2 text-sm font-semibold text-charcoal">{c.extensionOrLabel}</p>
              <p className="mt-1 text-xs text-muted">{c.availability} · {c.location}</p>
              {c.notes && <p className="mt-2 text-xs text-muted">{c.notes}</p>}
            </Card>
          ))}
        </div>
      )}

      {(data?.concerns ?? []).length > 0 && (
        <Card className="p-6">
          <h2 className="font-display text-base font-bold text-charcoal mb-3">My Safety Concern Reports</h2>
          <div className="space-y-2.5">
            {data.concerns.map((sc: any) => (
              <div key={sc.id} className="flex items-center justify-between rounded-xl border border-border p-3 text-xs">
                <div>
                  <p className="font-semibold text-charcoal">{sc.title} · {sc.location}</p>
                  <p className="text-muted">{sc.description}</p>
                </div>
                <Badge tone={statusTone(sc.status)}>{sc.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Report Hostel Safety Concern">
        <div className="space-y-3">
          <input placeholder="Concern summary" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} className="rounded-xl border border-border px-3 py-2 text-sm" />
            <select value={severity} onChange={(e) => setSeverity(e.target.value)} className="rounded-xl border border-border px-3 py-2 text-sm">
              {['LOW', 'MEDIUM', 'HIGH'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <textarea rows={3} placeholder="Describe the safety hazard..." value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-border p-3 text-sm" />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="danger" disabled={title.length < 4 || description.length < 8} onClick={() => reportMutation.mutate()}>Submit Report</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
