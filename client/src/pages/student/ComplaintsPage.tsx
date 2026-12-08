import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Star, Wrench, Clock, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { toast } from '../../lib/toastBus';
import { Badge, Button, Card, EmptyState, Modal, SkeletonGrid, statusTone } from '../../components/ui/Primitives';
import { CozyModuleBanner } from '../../components/ui/BrandAssets';

const CATEGORIES = ['PLUMBING', 'ELECTRICAL', 'WIFI', 'CLEANING', 'FURNITURE', 'WATER_SUPPLY', 'LAUNDRY', 'OTHER'];

export function ComplaintsPage() {
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [filterCat, setFilterCat] = useState('ALL');
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [ratingTicket, setRatingTicket] = useState<any | null>(null);
  const [rating, setRating] = useState(5);
  const [ratingComment, setRatingComment] = useState('');

  // Form
  const [category, setCategory] = useState('PLUMBING');
  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [priority, setPriority] = useState('MEDIUM');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['complaints'],
    queryFn: () => apiRequest('/complaints'),
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append('category', category);
      fd.append('title', title);
      fd.append('location', location);
      fd.append('priority', priority);
      fd.append('description', description);
      if (imageFile) fd.append('image', imageFile);

      const res = await fetch('/api/complaints', {
        method: 'POST',
        body: fd,
        credentials: 'include',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Submission failed');
      return json;
    },
    onSuccess: () => {
      toast.success('Ticket submitted to HostelPulse');
      setCreateOpen(false);
      setTitle('');
      setLocation('');
      setDescription('');
      setImageFile(null);
      qc.invalidateQueries({ queryKey: ['complaints'] });
    },
    onError: (err: any) => toast.error('Could not create ticket', err.message),
  });

  const rateMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/complaints/${ratingTicket.id}/rate`, {
        method: 'POST',
        json: { rating, ratingComment },
      }),
    onSuccess: () => {
      toast.success('Thank you for rating the resolution!');
      setRatingTicket(null);
      setRatingComment('');
      qc.invalidateQueries({ queryKey: ['complaints'] });
    },
  });

  const tickets = (data?.complaints ?? []).filter((c: any) => filterCat === 'ALL' || c.category === filterCat);

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="berry"
        eyebrow="HostelPulse Care"
        title="Complaints & Room Maintenance"
        description="Log room or hallway repairs in seconds, follow live technician milestones, and rate completed fixes."
        icon={<Wrench className="h-6 w-6" />}
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> New Complaint
          </Button>
        }
      />

      {/* Filter pills */}
      <div className="flex flex-wrap gap-1.5">
        {['ALL', ...CATEGORIES].map((c) => (
          <button
            key={c}
            onClick={() => setFilterCat(c)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
              filterCat === c ? 'bg-charcoal text-white' : 'border border-border bg-white text-muted hover:text-charcoal'
            }`}
          >
            {c.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={<Wrench className="h-6 w-6" />}
          title="No complaint tickets found"
          description="Everything looks smooth! Click 'New Complaint' if anything in your block needs maintenance."
          action={<Button onClick={() => setCreateOpen(true)}>Submit Ticket</Button>}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {tickets.map((t: any) => (
            <Card key={t.id} hover className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-semibold text-muted">{t.ticketNumber}</span>
                    <h3 className="mt-0.5 font-display text-base font-bold text-charcoal">{t.title}</h3>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge tone={statusTone(t.status)}>{t.status.replace(/_/g, ' ')}</Badge>
                    <Badge tone={statusTone(t.priority)}>{t.priority}</Badge>
                  </div>
                </div>
                <p className="mt-2 text-xs text-muted line-clamp-2">{t.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-muted">
                  <span>{t.category}</span>
                  <span>·</span>
                  <span>{t.location}</span>
                  {t.assignedStaff && (
                    <>
                      <span>·</span>
                      <span className="text-charcoal font-medium">Assigned: {t.assignedStaff.fullName}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                <span className="flex items-center gap-1 text-[11px] text-muted">
                  <Clock className="h-3.5 w-3.5" /> SLA due {new Date(t.slaDueAt).toLocaleDateString()}
                </span>
                <div className="flex gap-2">
                  {t.status === 'RESOLVED' && !t.rating && (
                    <Button size="sm" variant="secondary" onClick={() => setRatingTicket(t)}>
                      <Star className="h-3.5 w-3.5 text-warning" /> Rate Fix
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" onClick={() => setSelectedTicket(t)}>
                    Timeline
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* New Complaint Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Submit Maintenance Ticket">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-3.5"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-border px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full rounded-xl border border-border px-3 py-2 text-sm"
              >
                {['LOW', 'MEDIUM', 'HIGH', 'URGENT'].map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Title</label>
            <input
              required
              minLength={4}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Short summary of the issue"
              className="w-full rounded-xl border border-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Location</label>
            <input
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Block A, Room A-204"
              className="w-full rounded-xl border border-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <textarea
              required
              minLength={8}
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-border p-3 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Optional Photo (PNG/JPG/WebP, max 3MB)</label>
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              className="text-xs text-muted"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Submitting...' : 'Submit Ticket'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Timeline Modal */}
      <Modal
        open={!!selectedTicket}
        onClose={() => setSelectedTicket(null)}
        title={`Ticket ${selectedTicket?.ticketNumber}`}
        description={selectedTicket?.title}
      >
        <div className="space-y-4">
          {selectedTicket?.imageUrl && (
            <img src={selectedTicket.imageUrl} alt="Attachment" className="max-h-48 w-full rounded-xl object-cover border border-border" />
          )}
          <div className="space-y-3 border-l-2 border-border pl-4">
            {(selectedTicket?.history ?? []).map((h: any) => (
              <div key={h.id} className="relative">
                <CheckCircle2 className="absolute -left-[25px] top-0.5 h-4 w-4 bg-white text-accent" />
                <p className="text-xs font-semibold text-charcoal">
                  {h.toStatus.replace(/_/g, ' ')} · <span className="font-normal text-muted">{h.changedBy?.fullName}</span>
                </p>
                <p className="text-xs text-muted">{h.note}</p>
                <p className="text-[10px] text-muted">{new Date(h.createdAt).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* Rating Modal */}
      <Modal open={!!ratingTicket} onClose={() => setRatingTicket(null)} title="Rate Resolution Quality">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                onClick={() => setRating(n)}
                className={`rounded-xl border px-3 py-2 text-sm font-bold ${
                  rating >= n ? 'border-warning bg-[#FDF4E4] text-warning' : 'border-border text-muted'
                }`}
              >
                ★ {n}
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            value={ratingComment}
            onChange={(e) => setRatingComment(e.target.value)}
            placeholder="Optional feedback on technician response..."
            className="w-full rounded-xl border border-border p-3 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setRatingTicket(null)}>Cancel</Button>
            <Button onClick={() => rateMutation.mutate()}>Submit Rating</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
