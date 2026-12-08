import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { SearchCheck, ShoppingBag, Plus, Sparkles, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { toast } from '../../lib/toastBus';
import { Badge, Button, Card, EmptyState, Modal, SkeletonGrid, statusTone } from '../../components/ui/Primitives';
import { CozyModuleBanner } from '../../components/ui/BrandAssets';

export function LostFoundPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<'ALL' | 'LOST' | 'FOUND'>('ALL');
  const [search, setSearch] = useState('');
  const [reportOpen, setReportOpen] = useState(false);
  const [claimItem, setClaimItem] = useState<any | null>(null);
  const [proofDescription, setProofDescription] = useState('');

  // Report form
  const [type, setType] = useState<'LOST' | 'FOUND'>('LOST');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('ELECTRONICS');
  const [location, setLocation] = useState('');
  const [itemDate, setItemDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['lost-found'],
    queryFn: () => apiRequest('/lost-found'),
  });

  const reportMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append('type', type);
      fd.append('title', title);
      fd.append('category', category);
      fd.append('location', location);
      fd.append('itemDate', itemDate);
      fd.append('description', description);
      if (imageFile) fd.append('image', imageFile);
      const res = await fetch('/api/lost-found', { method: 'POST', body: fd, credentials: 'include' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to post item');
      return json;
    },
    onSuccess: () => {
      toast.success('Lost & Found report posted');
      setReportOpen(false);
      setTitle('');
      setLocation('');
      setDescription('');
      setImageFile(null);
      qc.invalidateQueries({ queryKey: ['lost-found'] });
    },
    onError: (err: any) => toast.error('Could not post item', err.message),
  });

  const claimMutation = useMutation({
    mutationFn: () =>
      apiRequest(`/lost-found/${claimItem.id}/claims`, {
        method: 'POST',
        json: { proofDescription },
      }),
    onSuccess: () => {
      toast.success('Ownership claim submitted', 'Warden administration will verify before handover.');
      setClaimItem(null);
      setProofDescription('');
      qc.invalidateQueries({ queryKey: ['lost-found'] });
    },
    onError: (err: any) => toast.error('Claim failed', err.message),
  });

  const items = (data?.items ?? []).filter((i: any) => {
    const matchTab = tab === 'ALL' || i.type === tab;
    const matchSearch =
      !search ||
      i.title.toLowerCase().includes(search.toLowerCase()) ||
      i.location.toLowerCase().includes(search.toLowerCase());
    return matchTab && matchSearch;
  });

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="ocean"
        eyebrow="Reunite & Recover"
        title="Lost & Found Portal"
        description="Reunite misplaced items with their owners safely — powered by similarity matching and warden verification."
        icon={<SearchCheck className="h-6 w-6" />}
        actions={
          <Button onClick={() => setReportOpen(true)}>
            <Plus className="h-4 w-4" /> Report Item
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1.5 rounded-xl bg-sand p-1 w-fit">
          {(['ALL', 'LOST', 'FOUND'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                tab === t ? 'bg-white text-charcoal shadow-sm' : 'text-muted'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by item or location..."
          className="rounded-xl border border-border bg-white px-3.5 py-2 text-sm outline-none focus:border-accent sm:w-72"
        />
      </div>

      {isLoading ? (
        <SkeletonGrid count={3} />
      ) : items.length === 0 ? (
        <EmptyState icon={<SearchCheck className="h-6 w-6" />} title="No items matching filter" description="Report a lost or found item above." />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {items.map((item: any) => (
            <Card key={item.id} hover className="p-5 flex flex-col justify-between">
              <div>
                {item.imageUrl && (
                  <img src={item.imageUrl} alt={item.title} className="mb-3 h-40 w-full rounded-xl object-cover border border-border" />
                )}
                <div className="flex items-center justify-between gap-2">
                  <Badge tone={item.type === 'LOST' ? 'danger' : 'success'}>{item.type}</Badge>
                  <Badge tone={statusTone(item.status)}>{item.status}</Badge>
                </div>
                <h3 className="mt-2.5 font-display text-base font-bold text-charcoal">{item.title}</h3>
                <p className="mt-1 text-xs text-muted">{item.description}</p>
                <p className="mt-2 text-[11px] text-muted">
                  {item.location} · {item.itemDate} · Reported by {item.reporter?.fullName}
                </p>

                {item.possibleMatches?.length > 0 && (
                  <div className="mt-3 rounded-xl border border-[#FFD8C7] bg-[#FFF8F4] p-2.5 text-[11px]">
                    <p className="flex items-center gap-1 font-semibold text-[#D9531E]">
                      <Sparkles className="h-3 w-3" /> Possible Match Suggestion (Requires Confirmation)
                    </p>
                    {item.possibleMatches.map((m: any) => (
                      <p key={m.id} className="mt-1 text-charcoal/85">
                        {m.type}: {m.title} ({m.score}% similarity)
                      </p>
                    ))}
                  </div>
                )}
              </div>

              {item.type === 'FOUND' && item.status === 'OPEN' && (
                <div className="mt-4 pt-3 border-t border-border">
                  <Button size="sm" variant="secondary" className="w-full" onClick={() => setClaimItem(item)}>
                    Submit Ownership Claim
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <Modal open={reportOpen} onClose={() => setReportOpen(false)} title="Report Lost or Found Item">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            reportMutation.mutate();
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <select value={type} onChange={(e) => setType(e.target.value as any)} className="rounded-xl border border-border px-3 py-2 text-sm">
              <option value="LOST">LOST</option>
              <option value="FOUND">FOUND</option>
            </select>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-border px-3 py-2 text-sm">
              {['ELECTRONICS', 'BOOKS', 'ESSENTIALS', 'KEYS_ID', 'OTHER'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <input required placeholder="Item title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} className="rounded-xl border border-border px-3 py-2 text-sm" />
            <input type="date" required value={itemDate} onChange={(e) => setItemDate(e.target.value)} className="rounded-xl border border-border px-3 py-2 text-sm" />
          </div>
          <textarea required rows={3} placeholder="Identifying details (avoid posting private phone numbers)" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-border p-3 text-sm" />
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => setImageFile(e.target.files?.[0] || null)} className="text-xs text-muted" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setReportOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={reportMutation.isPending}>Submit Report</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!claimItem} onClose={() => setClaimItem(null)} title={`Claim: ${claimItem?.title}`}>
        <div className="space-y-4">
          <p className="text-xs text-muted">Describe unique marks, contents, or serial details so the hostel warden can verify ownership.</p>
          <textarea
            rows={3}
            value={proofDescription}
            onChange={(e) => setProofDescription(e.target.value)}
            placeholder="Ownership verification details..."
            className="w-full rounded-xl border border-border p-3 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setClaimItem(null)}>Cancel</Button>
            <Button disabled={proofDescription.trim().length < 6} onClick={() => claimMutation.mutate()}>Submit Claim</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function MarketplacePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [catFilter, setCatFilter] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('BOOKS');
  const [listingType, setListingType] = useState('SELL');
  const [priceInr, setPriceInr] = useState(0);
  const [handoverSpot, setHandoverSpot] = useState('Cedar Horizon Reception Desk');

  const { data, isLoading } = useQuery({
    queryKey: ['marketplace'],
    queryFn: () => apiRequest('/marketplace'),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest('/marketplace', {
        method: 'POST',
        json: { title, description, category, listingType, priceInr, handoverSpot },
      }),
    onSuccess: () => {
      toast.success('Listing published!');
      setCreateOpen(false);
      setTitle('');
      setDescription('');
      qc.invalidateQueries({ queryKey: ['marketplace'] });
    },
    onError: (err: any) => toast.error('Listing error', err.message),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiRequest(`/marketplace/${id}`, { method: 'PATCH', json: { status } }),
    onSuccess: () => {
      toast.info('Listing updated');
      qc.invalidateQueries({ queryKey: ['marketplace'] });
    },
  });

  const listings = (data?.listings ?? []).filter(
    (l: any) =>
      (typeFilter === 'ALL' || l.listingType === typeFilter) &&
      (catFilter === 'ALL' || l.category === catFilter),
  );

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="sage"
        eyebrow="Neighborly Exchange"
        title="Student Marketplace"
        description="Buy, swap, borrow, donate, or request textbooks and hostel essentials at trusted campus desks."
        icon={<ShoppingBag className="h-6 w-6" />}
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Create Listing
          </Button>
        }
      />

      <div className="flex items-center gap-2 rounded-2xl border border-[#C5EBD9] bg-[#F2FAF6] px-4 py-3 text-xs text-[#217A56]">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <span>{data?.safetyGuidance || 'Always inspect items and complete handovers at supervised hostel reception desks.'}</span>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'SELL', 'EXCHANGE', 'BORROW', 'DONATE', 'REQUEST'].map((t) => (
            <button
              key={t}
              onClick={() => setTypeFilter(t)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                typeFilter === t ? 'bg-accent text-white' : 'border border-border bg-white text-muted hover:text-charcoal'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="rounded-xl border border-border bg-white px-3 py-1.5 text-xs font-medium"
        >
          {['ALL', 'BOOKS', 'CALCULATORS', 'STATIONERY', 'ELECTRONICS', 'SPORTS', 'UMBRELLAS', 'ESSENTIALS', 'OTHER'].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <SkeletonGrid count={4} />
      ) : listings.length === 0 ? (
        <EmptyState icon={<ShoppingBag className="h-6 w-6" />} title="No listings match your filter" description="Be the first to post a book, umbrella, or calculator." />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.map((l: any) => (
            <Card key={l.id} hover className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <Badge tone={statusTone(l.listingType)}>{l.listingType}</Badge>
                  <span className="text-[11px] font-medium text-muted">{l.category}</span>
                </div>
                <h3 className="mt-2.5 font-display text-base font-bold text-charcoal">{l.title}</h3>
                <p className="mt-1 text-xs text-muted line-clamp-3">{l.description}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-border">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-charcoal tabular-nums">
                    {l.listingType === 'SELL' ? `₹${l.priceInr}` : l.listingType}
                  </span>
                  <span className="text-muted">Handover: {l.handoverSpot}</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
                  <span>By {l.seller?.fullName}</span>
                  {l.sellerId === user?.id && l.status === 'ACTIVE' && (
                    <button
                      onClick={() => statusMutation.mutate({ id: l.id, status: 'COMPLETED' })}
                      className="font-semibold text-success hover:underline"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Marketplace Listing">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-3"
        >
          <input required placeholder="Item title" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <select value={listingType} onChange={(e) => setListingType(e.target.value)} className="rounded-xl border border-border px-3 py-2 text-sm">
              {['SELL', 'EXCHANGE', 'BORROW', 'DONATE', 'REQUEST'].map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-border px-3 py-2 text-sm">
              {['BOOKS', 'CALCULATORS', 'STATIONERY', 'ELECTRONICS', 'SPORTS', 'UMBRELLAS', 'ESSENTIALS', 'OTHER'].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          {listingType === 'SELL' && (
            <input type="number" min={0} placeholder="Price (INR)" value={priceInr} onChange={(e) => setPriceInr(Number(e.target.value))} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          )}
          <input required placeholder="Safe handover location" value={handoverSpot} onChange={(e) => setHandoverSpot(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          <textarea required rows={3} placeholder="Condition & item details" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-border p-3 text-sm" />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={createMutation.isPending}>Publish Listing</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
