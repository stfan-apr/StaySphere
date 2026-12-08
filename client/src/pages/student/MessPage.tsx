import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UtensilsCrossed, Check, X, Star } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { toast } from '../../lib/toastBus';
import { Badge, Button, Card, Modal, SkeletonGrid } from '../../components/ui/Primitives';
import { CozyModuleBanner } from '../../components/ui/BrandAssets';

const DAYS = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
const WEEKDAYS = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'];

export function MessPage() {
  const qc = useQueryClient();
  const [selectedDay, setSelectedDay] = useState(WEEKDAYS[new Date().getDay()]);
  const todayIso = new Date().toISOString().slice(0, 10);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [mealType, setMealType] = useState('LUNCH');
  const [rating, setRating] = useState(4);
  const [comment, setComment] = useState('');
  const [wasteGramsEst, setWasteGramsEst] = useState(20);

  const { data: menuData, isLoading } = useQuery({
    queryKey: ['mess-menu'],
    queryFn: () => apiRequest('/mess/menu'),
  });

  const { data: attData } = useQuery({
    queryKey: ['mess-attendance', todayIso],
    queryFn: () => apiRequest(`/mess/attendance/mine?date=${todayIso}`),
  });

  const { data: fbData } = useQuery({
    queryKey: ['mess-feedback'],
    queryFn: () => apiRequest('/mess/feedback'),
  });

  const toggleAttendance = useMutation({
    mutationFn: ({ mealType, attending }: { mealType: string; attending: boolean }) =>
      apiRequest('/mess/attendance', { method: 'POST', json: { date: todayIso, mealType, attending } }),
    onSuccess: () => {
      toast.success('Meal preference updated', 'Used strictly for aggregate kitchen demand estimation.');
      qc.invalidateQueries({ queryKey: ['mess-attendance'] });
    },
  });

  const submitFeedback = useMutation({
    mutationFn: () =>
      apiRequest('/mess/feedback', {
        method: 'POST',
        json: { date: todayIso, mealType, rating, comment, wasteGramsEst },
      }),
    onSuccess: () => {
      toast.success('Feedback & waste log recorded');
      setFeedbackOpen(false);
      setComment('');
      qc.invalidateQueries({ queryKey: ['mess-feedback'] });
    },
  });

  const dayMenus = (menuData?.menus ?? []).filter((m: any) => m.dayOfWeek === selectedDay);
  const attendanceMap = new Map<string, boolean>(
    (attData?.records ?? []).map((r: any) => [r.mealType, r.attending]),
  );

  return (
    <div className="space-y-6">
      <CozyModuleBanner
        theme="amber"
        eyebrow="Kitchen & Nutrition"
        title="Mess & Food Hub"
        description="Browse the cozy weekly dining spread, toggle meal attendance privately, and help cut food waste."
        icon={<UtensilsCrossed className="h-6 w-6" />}
        actions={
          <Button onClick={() => setFeedbackOpen(true)}>
            <Star className="h-4 w-4" /> Rate Meal & Log Waste
          </Button>
        }
      />

      {/* Today's Private Attendance Strip */}
      <Card className="p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-3">
          <div>
            <h2 className="font-display text-base font-bold text-charcoal">Today's Meal Attendance ({todayIso})</h2>
            <p className="text-xs text-muted">Private to you — kitchen staff only see aggregate headcount estimates.</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          {['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'].map((m) => {
            const isGoing = attendanceMap.get(m) ?? true;
            return (
              <div key={m} className="flex items-center justify-between rounded-xl border border-border bg-ivory/60 px-3.5 py-2.5">
                <span className="text-xs font-bold text-charcoal">{m}</span>
                <div className="flex gap-1">
                  <button
                    onClick={() => toggleAttendance.mutate({ mealType: m, attending: true })}
                    className={`rounded-lg p-1.5 text-xs ${isGoing ? 'bg-success text-white' : 'bg-white text-muted border border-border'}`}
                    title="Attending"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => toggleAttendance.mutate({ mealType: m, attending: false })}
                    className={`rounded-lg p-1.5 text-xs ${!isGoing ? 'bg-danger text-white' : 'bg-white text-muted border border-border'}`}
                    title="Skipping"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Weekly Menu Day Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {DAYS.map((d) => (
          <button
            key={d}
            onClick={() => setSelectedDay(d)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              selectedDay === d ? 'bg-accent text-white' : 'border border-border bg-white text-muted hover:text-charcoal'
            }`}
          >
            {d.charAt(0) + d.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {isLoading ? (
        <SkeletonGrid count={4} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'].map((type) => {
            const meal = dayMenus.find((m: any) => m.mealType === type);
            return (
              <Card key={type} className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <UtensilsCrossed className="h-4 w-4 text-accent" />
                    <h3 className="font-display text-sm font-bold text-charcoal">{type}</h3>
                  </div>
                  {meal?.isSpecial && <Badge tone="accent">Special</Badge>}
                </div>
                <ul className="mt-3 space-y-1.5 text-xs text-charcoal/85">
                  {(meal?.items ?? ['Menu pending']).map((item: string) => (
                    <li key={item} className="flex items-center gap-2">
                      <span className="h-1.5 w-1.5 rounded-full bg-coral shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
                {meal && <p className="mt-4 text-[11px] text-muted tabular-nums">Approx. {meal.caloriesEst} kcal</p>}
              </Card>
            );
          })}
        </div>
      )}

      {/* Recent Community Ratings */}
      <Card className="p-6">
        <h2 className="font-display text-base font-bold text-charcoal mb-4">Recent Mess Quality & Waste Logs</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {(fbData?.feedbacks ?? []).slice(0, 6).map((f: any) => (
            <div key={f.id} className="rounded-xl border border-border bg-ivory/50 p-3.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-charcoal">{f.mealType}</span>
                <span className="font-semibold text-warning">★ {f.rating}/5</span>
              </div>
              <p className="mt-1.5 text-charcoal/85">{f.comment || 'No comment added.'}</p>
              <p className="mt-2 text-[11px] text-muted tabular-nums">
                {f.date} · Plate waste: ~{f.wasteGramsEst}g
              </p>
            </div>
          ))}
        </div>
      </Card>

      <Modal open={feedbackOpen} onClose={() => setFeedbackOpen(false)} title="Meal Feedback & Food Waste Log">
        <div className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold mb-1">Meal</label>
            <select value={mealType} onChange={(e) => setMealType(e.target.value)} className="w-full rounded-xl border border-border px-3 py-2 text-sm">
              {['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Rating ({rating}/5)</label>
            <input type="range" min={1} max={5} value={rating} onChange={(e) => setRating(Number(e.target.value))} className="w-full accent-[#FF7138]" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Estimated Plate Waste (grams)</label>
            <input type="number" min={0} max={500} value={wasteGramsEst} onChange={(e) => setWasteGramsEst(Number(e.target.value))} className="w-full rounded-xl border border-border px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Comments</label>
            <textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Taste, temperature, hygiene..." className="w-full rounded-xl border border-border p-3 text-sm" />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setFeedbackOpen(false)}>Cancel</Button>
            <Button onClick={() => submitFeedback.mutate()}>Submit Feedback</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
