import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Megaphone, Search, CheckCircle2, Siren } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { toast } from '../../lib/toastBus';
import { Badge, Button, Card, EmptyState, SkeletonGrid, statusTone } from '../../components/ui/Primitives';
import { CozyModuleBanner } from '../../components/ui/BrandAssets';

export function NoticesPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');

  const { data, isLoading } = useQuery({
    queryKey: ['notices'],
    queryFn: () => apiRequest('/notices'),
  });

  const ackMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/notices/${id}/acknowledge`, { method: 'POST' }),
    onSuccess: () => {
      toast.success('Notice acknowledged');
      qc.invalidateQueries({ queryKey: ['notices'] });
    },
  });

  const filtered = (data?.notices ?? []).filter((n: any) => {
    const matchCat = category === 'ALL' || n.category === category;
    const matchText =
      !search ||
      n.title.toLowerCase().includes(search.toLowerCase()) ||
      n.body.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchText;
  });

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="sunrise"
        eyebrow="Campus Circulars"
        title="Digital Notice Board"
        description="Stay in the loop with warm block updates, maintenance schedules, cultural events, and emergency notices."
        icon={<Megaphone className="h-6 w-6" />}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notices..."
            className="w-full rounded-xl border border-border bg-white pl-10 pr-4 py-2 text-sm outline-none focus:border-accent"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'IMPORTANT', 'MAINTENANCE', 'EVENT', 'EMERGENCY', 'GENERAL'].map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                category === c ? 'bg-charcoal text-white' : 'border border-border bg-white text-muted hover:text-charcoal'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : filtered.length === 0 ? (
        <EmptyState icon={<Megaphone className="h-6 w-6" />} title="No notices found" description="Try clearing your search or category filter." />
      ) : (
        <div className="space-y-4">
          {filtered.map((n: any) => (
            <Card
              key={n.id}
              className={`p-6 ${n.isEmergency ? 'border-danger/60 bg-[#FFF8F8]' : ''}`}
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {n.isEmergency && <Siren className="h-4 w-4 text-danger" />}
                    <Badge tone={statusTone(n.priority)}>{n.category}</Badge>
                    <Badge tone="neutral">
                      Scope: {n.targetScope}
                      {n.targetBlock ? ` (${n.targetBlock.code})` : ''}
                    </Badge>
                    <span className="text-xs text-muted">{new Date(n.publishAt).toLocaleDateString()}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-charcoal">{n.title}</h3>
                  <p className="text-sm leading-relaxed text-charcoal/85">{n.body}</p>
                  <p className="text-xs text-muted">Posted by {n.author?.fullName}</p>
                </div>

                {n.requiresAck && (
                  <div className="shrink-0">
                    {n.acknowledgedByMe ? (
                      <Badge tone="success">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Acknowledged
                      </Badge>
                    ) : (
                      <Button size="sm" onClick={() => ackMutation.mutate(n.id)}>
                        Acknowledge Notice
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
