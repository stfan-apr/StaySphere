import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, CalendarCheck, Clock, MapPin, Users, LayoutGrid, List } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { toast } from '../../lib/toastBus';
import { Badge, Button, Card, EmptyState, Modal, SkeletonGrid, statusTone } from '../../components/ui/Primitives';
import { CozyModuleBanner } from '../../components/ui/BrandAssets';

export function FacilitiesPage() {
  const qc = useQueryClient();
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [viewMode, setViewMode] = useState<'CALENDAR' | 'LIST'>('CALENDAR');
  const [bookingSlot, setBookingSlot] = useState<{ hour: number; label: string } | null>(null);
  const [durationHours, setDurationHours] = useState(1);
  const [purpose, setPurpose] = useState('');

  const { data: facData, isLoading } = useQuery({
    queryKey: ['facilities'],
    queryFn: async () => {
      const res = await apiRequest('/facilities');
      if (!selectedFacilityId && res.facilities?.[0]) {
        setSelectedFacilityId(res.facilities[0].id);
      }
      return res;
    },
  });

  const activeFacilityId = selectedFacilityId || facData?.facilities?.[0]?.id;

  const { data: slotData } = useQuery({
    queryKey: ['facility-slots', activeFacilityId, selectedDate],
    enabled: !!activeFacilityId,
    queryFn: () => apiRequest(`/facilities/${activeFacilityId}/slots?date=${selectedDate}`),
  });

  const { data: myBookingsData } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: () => apiRequest('/facilities/bookings/list'),
  });

  const bookMutation = useMutation({
    mutationFn: () =>
      apiRequest('/facilities/bookings', {
        method: 'POST',
        json: {
          facilityId: activeFacilityId,
          date: selectedDate,
          startHour: bookingSlot!.hour,
          endHour: bookingSlot!.hour + durationHours,
          purpose,
        },
      }),
    onSuccess: () => {
      toast.success('Reservation saved!');
      setBookingSlot(null);
      setPurpose('');
      qc.invalidateQueries({ queryKey: ['facility-slots'] });
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
      qc.invalidateQueries({ queryKey: ['facilities'] });
    },
    onError: (err: any) => toast.error('Booking failed', err.message),
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => apiRequest(`/facilities/bookings/${id}/cancel`, { method: 'POST' }),
    onSuccess: () => {
      toast.info('Booking cancelled');
      qc.invalidateQueries({ queryKey: ['facility-slots'] });
      qc.invalidateQueries({ queryKey: ['my-bookings'] });
    },
  });

  const selectedFacility = facData?.facilities?.find((f: any) => f.id === activeFacilityId);

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="terracotta"
        eyebrow="Zero-Conflict Slots"
        title="Facility Discovery & Booking"
        description="Book cozy study rooms, badminton courts, gym sessions, and skyline lounges without double-booking surprises."
        icon={<CalendarCheck className="h-6 w-6" />}
        actions={
          <div className="flex items-center gap-1 rounded-xl border border-border bg-white p-1 shadow-sm">
            <button
              onClick={() => setViewMode('CALENDAR')}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'CALENDAR' ? 'bg-accent text-white' : 'text-muted hover:text-charcoal'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Slot Grid
            </button>
            <button
              onClick={() => setViewMode('LIST')}
              className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold ${
                viewMode === 'LIST' ? 'bg-accent text-white' : 'text-muted hover:text-charcoal'
              }`}
            >
              <List className="h-3.5 w-3.5" /> Bookings List
            </button>
          </div>
        }
      />

      {isLoading ? (
        <SkeletonGrid count={4} />
      ) : viewMode === 'CALENDAR' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Facility Selector Cards */}
          <div className="space-y-3 lg:col-span-5">
            {(facData?.facilities ?? []).map((f: any) => (
              <button
                key={f.id}
                onClick={() => setSelectedFacilityId(f.id)}
                className={`w-full text-left rounded-2xl border p-4 transition-all ${
                  f.id === activeFacilityId
                    ? 'border-accent bg-white shadow-elevated ring-1 ring-accent/20'
                    : 'border-border bg-white hover:border-[#D5D1C8]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                      {f.category.replace(/_/g, ' ')}
                    </span>
                    <h3 className="mt-0.5 font-display text-base font-bold text-charcoal">{f.name}</h3>
                  </div>
                  <Badge tone={statusTone(f.status)}>{f.status}</Badge>
                </div>
                <p className="mt-1.5 text-xs text-muted line-clamp-2">{f.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-muted">
                  <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {f.location}</span>
                  <span className="flex items-center gap-1"><Users className="h-3 w-3" /> Cap {f.capacity}</span>
                  <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {f.openHour}:00–{f.closeHour}:00</span>
                </div>
              </button>
            ))}
          </div>

          {/* Slot Calendar Panel */}
          <Card className="p-6 lg:col-span-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
              <div>
                <h2 className="font-display text-lg font-bold text-charcoal">{selectedFacility?.name}</h2>
                <p className="text-xs text-muted">
                  {selectedFacility?.requiresApproval ? 'Requires admin approval · ' : 'Instant confirmation · '}
                  7-day utilization: {selectedFacility?.utilizationPct ?? 0}%
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="rounded-xl border border-border px-3 py-1.5 text-xs font-medium outline-none focus:border-accent"
                />
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {(slotData?.slots ?? []).map((s: any) => (
                <button
                  key={s.hour}
                  disabled={!s.available}
                  onClick={() => setBookingSlot({ hour: s.hour, label: s.label })}
                  className={`rounded-xl border p-3 text-left transition ${
                    s.mine
                      ? 'border-accent bg-[#FFF1EB]'
                      : s.available
                        ? 'border-border bg-ivory/40 hover:border-accent hover:bg-white'
                        : 'border-border/60 bg-sand/60 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <p className="text-xs font-bold text-charcoal tabular-nums">{s.label}</p>
                  <p className="mt-1 text-[11px] text-muted">
                    {s.mine ? 'Your Booking' : s.available ? 'Available' : 'Booked'}
                  </p>
                </button>
              ))}
            </div>
          </Card>
        </div>
      ) : (
        <Card className="p-6">
          <h2 className="font-display text-base font-bold text-charcoal mb-4">My Reservation History</h2>
          {(myBookingsData?.bookings ?? []).length === 0 ? (
            <EmptyState
              icon={<CalendarCheck className="h-6 w-6" />}
              title="No bookings yet"
              description="Switch to Slot Grid to reserve a study pod, court, or gym slot."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-muted">
                    <th className="py-2 pr-4">Facility</th>
                    <th className="py-2 pr-4">Date & Time</th>
                    <th className="py-2 pr-4">Purpose</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {myBookingsData.bookings.map((b: any) => (
                    <tr key={b.id}>
                      <td className="py-3 pr-4 font-semibold text-charcoal">{b.facility?.name}</td>
                      <td className="py-3 pr-4 tabular-nums text-muted">
                        {b.date} · {String(b.startHour).padStart(2, '0')}:00–{String(b.endHour).padStart(2, '0')}:00
                      </td>
                      <td className="py-3 pr-4 text-charcoal/80">{b.purpose}</td>
                      <td className="py-3 pr-4"><Badge tone={statusTone(b.status)}>{b.status}</Badge></td>
                      <td className="py-3 text-right">
                        {(b.status === 'CONFIRMED' || b.status === 'PENDING') && (
                          <Button size="sm" variant="secondary" onClick={() => cancelMutation.mutate(b.id)}>
                            Cancel
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      <Modal
        open={!!bookingSlot}
        onClose={() => setBookingSlot(null)}
        title={`Confirm Reservation — ${selectedFacility?.name}`}
        description={`${selectedDate} starting at ${bookingSlot?.label}`}
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Duration</label>
            <select
              value={durationHours}
              onChange={(e) => setDurationHours(Number(e.target.value))}
              className="w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-accent"
            >
              <option value={1}>1 Hour</option>
              <option value={2}>2 Hours</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Purpose</label>
            <input
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              placeholder="e.g., Group algorithm study session"
              className="w-full rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-accent"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setBookingSlot(null)}>Cancel</Button>
            <Button disabled={purpose.trim().length < 3 || bookMutation.isPending} onClick={() => bookMutation.mutate()}>
              {bookMutation.isPending ? 'Reserving...' : 'Confirm Booking'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
