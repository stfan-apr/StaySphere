import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Waves, Clock, AlertTriangle, CheckCircle2, XCircle, History } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { toast } from '../../lib/toastBus';
import { Badge, Button, Card, EmptyState, Modal, SkeletonGrid, statusTone } from '../../components/ui/Primitives';
import { CozyModuleBanner } from '../../components/ui/BrandAssets';

export function LaundryPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [faultMachine, setFaultMachine] = useState<any | null>(null);
  const [faultDesc, setFaultDesc] = useState('');
  const [notesByMachine, setNotesByMachine] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['laundry-machines'],
    queryFn: () => apiRequest('/laundry/machines'),
  });

  const joinMutation = useMutation({
    mutationFn: ({ machineId, notes }: { machineId: string; notes: string }) =>
      apiRequest(`/laundry/machines/${machineId}/join`, { method: 'POST', json: { notes } }),
    onSuccess: () => {
      toast.success('Joined FairQueue', 'Your position and wait time have been calculated.');
      qc.invalidateQueries({ queryKey: ['laundry-machines'] });
    },
    onError: (err: any) => toast.error('Could not join queue', err.message),
  });

  const actionMutation = useMutation({
    mutationFn: ({ entryId, action }: { entryId: string; action: 'cancel' | 'complete' }) =>
      apiRequest(`/laundry/entries/${entryId}/${action}`, { method: 'POST' }),
    onSuccess: (_, vars) => {
      toast.success(vars.action === 'complete' ? 'Cycle marked complete' : 'Queue entry cancelled');
      qc.invalidateQueries({ queryKey: ['laundry-machines'] });
    },
    onError: (err: any) => toast.error('Queue action failed', err.message),
  });

  const faultMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/laundry/machines/${faultMachine.id}/report-fault`, {
        method: 'POST',
        json: { description: faultDesc },
      }),
    onSuccess: () => {
      toast.success('Fault ticket submitted', 'Maintenance has been notified via HostelPulse.');
      setFaultMachine(null);
      setFaultDesc('');
    },
    onError: (err: any) => toast.error('Failed to report fault', err.message),
  });

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="ocean"
        eyebrow="FIFO Fairness Enforced"
        title="FairQueue — Smart Laundry Bay"
        description="See live machine cycles, wait cleanly from your room, and get pinged the moment your washer is ready."
        icon={<Waves className="h-6 w-6" />}
      />

      {isLoading ? (
        <SkeletonGrid count={4} />
      ) : (data?.machines ?? []).length === 0 ? (
        <EmptyState
          icon={<Waves className="h-6 w-6" />}
          title="No washing machines configured"
          description="Administrators have not added any laundry machines yet."
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {data.machines.map((m: any) => {
            const myEntry = m.queue.find((q: any) => q.userId === user?.id);
            const activeEntry = m.queue.find((q: any) => q.status === 'ACTIVE');

            return (
              <Card key={m.id} className="p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-12 w-12 items-center justify-center rounded-2xl border ${
                          m.status === 'AVAILABLE'
                            ? 'border-[#C5EBD9] bg-[#E9F7F1] text-success'
                            : m.status === 'IN_USE'
                              ? 'border-[#FFD8C7] bg-[#FFF1EB] text-accent'
                              : 'border-[#F4C8C6] bg-[#FCECEB] text-danger'
                        }`}
                      >
                        <Waves className={`h-6 w-6 ${m.status === 'IN_USE' ? 'animate-pulse' : ''}`} />
                      </div>
                      <div>
                        <h2 className="font-display text-lg font-bold text-charcoal">{m.name}</h2>
                        <p className="text-xs text-muted">
                          {m.blockName} · {m.location} · {m.cycleMinutes}m cycle
                        </p>
                      </div>
                    </div>
                    <Badge tone={statusTone(m.status)}>{m.status.replace(/_/g, ' ')}</Badge>
                  </div>

                  {/* Queue Progress Visualization */}
                  <div className="mt-5 rounded-2xl border border-border bg-ivory/60 p-4">
                    <div className="flex items-center justify-between text-xs font-semibold text-charcoal mb-3">
                      <span>Live FIFO Queue ({m.queue.length})</span>
                      <span className="text-muted">Grace window: {m.graceMinutes} min</span>
                    </div>

                    {m.queue.length === 0 ? (
                      <p className="text-xs text-muted py-3 text-center">
                        {m.isOperational ? 'Machine is free — join now to start immediately.' : 'Machine offline for maintenance.'}
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {m.queue.map((q: any) => (
                          <div
                            key={q.id}
                            className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${
                              q.userId === user?.id ? 'border-accent bg-[#FFF1EB]/60' : 'border-border bg-white'
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <span
                                className={`flex h-6 w-6 items-center justify-center rounded-full font-bold tabular-nums ${
                                  q.status === 'ACTIVE' ? 'bg-accent text-white' : 'bg-sand text-charcoal'
                                }`}
                              >
                                #{q.position}
                              </span>
                              <div>
                                <p className="font-semibold text-charcoal">
                                  {q.residentName} {q.userId === user?.id && <span className="text-accent">(You)</span>}
                                </p>
                                <p className="text-[11px] text-muted">Room {q.roomNumber}{q.notes ? ` · ${q.notes}` : ''}</p>
                              </div>
                            </div>
                            <div className="text-right">
                              <Badge tone={statusTone(q.status)}>{q.status}</Badge>
                              {q.status === 'WAITING' && (
                                <p className="mt-1 flex items-center justify-end gap-1 text-[11px] text-muted tabular-nums">
                                  <Clock className="h-3 w-3" /> ~{q.estimatedWaitMinutes}m wait
                                </p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Action Footer */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
                  {myEntry ? (
                    <div className="flex flex-wrap gap-2">
                      {myEntry.status === 'ACTIVE' && (
                        <Button
                          size="sm"
                          onClick={() => actionMutation.mutate({ entryId: myEntry.id, action: 'complete' })}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Finish Wash
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => actionMutation.mutate({ entryId: myEntry.id, action: 'cancel' })}
                      >
                        <XCircle className="h-3.5 w-3.5" /> Leave Queue
                      </Button>
                    </div>
                  ) : m.isOperational ? (
                    <div className="flex flex-1 items-center gap-2">
                      <input
                        type="text"
                        placeholder="Optional load note (e.g. Whites)"
                        value={notesByMachine[m.id] || ''}
                        onChange={(e) => setNotesByMachine((p) => ({ ...p, [m.id]: e.target.value }))}
                        className="h-9 flex-1 rounded-xl border border-border px-3 text-xs outline-none focus:border-accent"
                      />
                      <Button
                        size="sm"
                        disabled={joinMutation.isPending}
                        onClick={() => joinMutation.mutate({ machineId: m.id, notes: notesByMachine[m.id] || '' })}
                      >
                        {activeEntry ? 'Join Queue' : 'Start Now'}
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs font-medium text-danger">Unavailable during maintenance</span>
                  )}

                  <Button size="sm" variant="ghost" onClick={() => setFaultMachine(m)}>
                    <AlertTriangle className="h-3.5 w-3.5 text-warning" /> Report Fault
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Queue History */}
      <Card className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <History className="h-4 w-4 text-muted" />
          <h2 className="font-display text-base font-bold text-charcoal">My Recent Laundry History</h2>
        </div>
        {(data?.history ?? []).length === 0 ? (
          <p className="text-xs text-muted">No laundry events recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border text-muted">
                  <th className="py-2 pr-4 font-medium">Machine</th>
                  <th className="py-2 pr-4 font-medium">Action</th>
                  <th className="py-2 pr-4 font-medium">Wait Time</th>
                  <th className="py-2 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {data.history.map((h: any) => (
                  <tr key={h.id}>
                    <td className="py-2.5 pr-4 font-semibold text-charcoal">{h.machine?.name}</td>
                    <td className="py-2.5 pr-4"><Badge tone={statusTone(h.action)}>{h.action}</Badge></td>
                    <td className="py-2.5 pr-4 tabular-nums text-muted">{h.waitMinutes} mins</td>
                    <td className="py-2.5 text-muted">{new Date(h.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={!!faultMachine}
        onClose={() => setFaultMachine(null)}
        title={`Report Fault — ${faultMachine?.name}`}
        description="Creates a high-priority HostelPulse ticket directly for hostel maintenance."
      >
        <div className="space-y-4">
          <textarea
            rows={4}
            value={faultDesc}
            onChange={(e) => setFaultDesc(e.target.value)}
            placeholder="Describe the issue (e.g., door latch stuck, drainage error E04)..."
            className="w-full rounded-xl border border-border p-3 text-sm outline-none focus:border-accent"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setFaultMachine(null)}>Cancel</Button>
            <Button disabled={faultDesc.trim().length < 5 || faultMutation.isPending} onClick={() => faultMutation.mutate()}>
              Submit Fault Ticket
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
