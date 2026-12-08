import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Users,
  Waves,
  CalendarCheck,
  Wrench,
  Package,
  Leaf,
  AlertTriangle,
  Download,
  BarChart3,
  FileClock,
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { apiRequest } from '../../lib/api';
import { toast } from '../../lib/toastBus';
import { Badge, Button, Card, SkeletonGrid, StatCard, statusTone } from '../../components/ui/Primitives';
import { CozyModuleBanner } from '../../components/ui/BrandAssets';

export function AdminDashboard() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: () => apiRequest('/dashboard/admin'),
  });

  const escalateMutation = useMutation({
    mutationFn: () => apiRequest('/complaints/escalate-overdue', { method: 'POST' }),
    onSuccess: (res: any) => {
      toast.info(`SLA Escalation Check Complete`, `${res.escalatedCount} overdue ticket(s) escalated.`);
      qc.invalidateQueries({ queryKey: ['admin-dashboard'] });
    },
  });

  const k = data?.kpis;

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="sunrise"
        eyebrow="Warden Command"
        title="Hostel Administration Overview"
        description="Centralized operations cockpit for resident comfort, SLA compliance, FairQueue bays, and audit logs."
        icon={<BarChart3 className="h-6 w-6" />}
        actions={
          <>
            <Button variant="secondary" onClick={() => escalateMutation.mutate()}>
              <AlertTriangle className="h-4 w-4 text-warning" /> Run SLA Escalation Check
            </Button>
            <Link
              to="/admin/analytics"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover transition"
            >
              <BarChart3 className="h-4 w-4" /> Full Analytics
            </Link>
          </>
        }
      />

      {isLoading ? (
        <SkeletonGrid count={6} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard label="Residents" value={k?.residentCount ?? 0} icon={<Users className="h-5 w-5" />} />
            <StatCard label="Active Queues" value={k?.activeQueueCount ?? 0} icon={<Waves className="h-5 w-5" />} tone="accent" />
            <StatCard label="Pending Bookings" value={k?.pendingBookingsCount ?? 0} icon={<CalendarCheck className="h-5 w-5" />} tone="warning" />
            <StatCard label="Open Tickets" value={k?.openComplaintsCount ?? 0} hint={`${k?.overdueComplaintsCount ?? 0} overdue`} icon={<Wrench className="h-5 w-5" />} tone={k?.overdueComplaintsCount ? 'danger' : 'neutral'} />
            <StatCard label="Parcels Ready" value={k?.uncollectedParcelsCount ?? 0} icon={<Package className="h-5 w-5" />} tone="success" />
            <StatCard label="Open Eco Reports" value={k?.openEcoReportsCount ?? 0} icon={<Leaf className="h-5 w-5" />} tone="success" />
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Active Complaints Table */}
            <Card className="p-6 lg:col-span-7">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-bold text-charcoal">Open Maintenance Queue</h2>
                <Link to="/admin/complaints" className="text-xs font-semibold text-accent hover:underline">Manage All</Link>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-border text-muted">
                      <th className="py-2 pr-3">Ticket</th>
                      <th className="py-2 pr-3">Issue</th>
                      <th className="py-2 pr-3">Priority</th>
                      <th className="py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {(data?.recentComplaints ?? []).map((c: any) => (
                      <tr key={c.id}>
                        <td className="py-2.5 pr-3 font-mono font-semibold">{c.ticketNumber}</td>
                        <td className="py-2.5 pr-3">
                          <p className="font-semibold text-charcoal">{c.title}</p>
                          <p className="text-[11px] text-muted">{c.user?.fullName} · {c.location}</p>
                        </td>
                        <td className="py-2.5 pr-3"><Badge tone={statusTone(c.priority)}>{c.priority}</Badge></td>
                        <td className="py-2.5"><Badge tone={statusTone(c.status)}>{c.status}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            {/* Recent Audit Logs */}
            <Card className="p-6 lg:col-span-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display text-base font-bold text-charcoal flex items-center gap-2">
                  <FileClock className="h-4 w-4 text-muted" /> Recent Audit Trail
                </h2>
                <Link to="/admin/audit-logs" className="text-xs font-semibold text-accent hover:underline">Full Log</Link>
              </div>
              <div className="space-y-2.5">
                {(data?.recentAudits ?? []).map((a: any) => (
                  <div key={a.id} className="rounded-xl border border-border bg-ivory/60 px-3.5 py-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-charcoal">{a.action}</span>
                      <span className="text-[11px] text-muted">{new Date(a.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {a.actor?.fullName} · {a.entityType}
                    </p>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}

export function AdminAnalyticsPage() {
  const [blockId, setBlockId] = useState('ALL');

  const { data: blocksData } = useQuery({
    queryKey: ['admin-blocks'],
    queryFn: () => apiRequest('/admin/blocks'),
  });

  const { data, isLoading } = useQuery({
    queryKey: ['admin-analytics', blockId],
    queryFn: () => apiRequest(`/admin/analytics?blockId=${blockId}`),
  });

  const downloadCsv = (type: string) => {
    window.open(`/api/admin/export/${type}`, '_blank');
  };

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="ocean"
        eyebrow="Live Operational Intelligence"
        title="Operational Analytics"
        description="Live database metrics across laundry peak hours, facility utilization, recurring complaints, mess demand, and utilities."
        icon={<BarChart3 className="h-6 w-6" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={blockId}
              onChange={(e) => setBlockId(e.target.value)}
              className="rounded-xl border border-border bg-white px-3 py-2 text-xs font-semibold"
            >
              <option value="ALL">All Hostel Blocks</option>
              {(blocksData?.blocks ?? []).map((b: any) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <Button size="sm" variant="secondary" onClick={() => downloadCsv('complaints')}>
              <Download className="h-3.5 w-3.5" /> Export Complaints CSV
            </Button>
          </div>
        }
      />

      <div className="rounded-2xl border border-border bg-white px-4 py-3 text-xs text-muted">
        <strong>Provenance:</strong> {data?.dataSourceNotice || 'Computed from live PostgreSQL/Prisma records.'}
      </div>

      {isLoading ? (
        <SkeletonGrid count={4} />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatCard label="Residents" value={data?.summary?.residentsTotal ?? 0} />
            <StatCard label="Active Queues" value={data?.summary?.activeQueues ?? 0} tone="accent" />
            <StatCard label="Total Complaints" value={data?.summary?.totalComplaints ?? 0} />
            <StatCard label="Avg Resolution" value={`${data?.summary?.avgResolutionHours ?? 0}h`} tone="success" />
            <StatCard label="Active Market" value={data?.summary?.marketplaceActive ?? 0} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-6">
              <h2 className="font-display text-base font-bold text-charcoal mb-4">Peak Laundry Hours (Queue Events)</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.peakLaundryHours ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAE8E2" />
                    <XAxis dataKey="hour" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="events" fill="#FF7138" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="font-display text-base font-bold text-charcoal mb-4">Facility Utilization (7-Day %)</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.facilityUtilization ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAE8E2" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="utilizationPct" name="Utilization %" fill="#2E9B70" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="font-display text-base font-bold text-charcoal mb-4">Complaints by Category</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.recurringComplaints ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAE8E2" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#252525" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card className="p-6">
              <h2 className="font-display text-base font-bold text-charcoal mb-4">Aggregate Mess Attendance Confirmations</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data?.mealStats ?? []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EAE8E2" />
                    <XAxis dataKey="mealType" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="totalConfirmed" fill="#E9A23B" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
