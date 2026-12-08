import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Waves,
  CalendarCheck,
  Wrench,
  Package,
  UtensilsCrossed,
  Leaf,
  Megaphone,
  Sparkles,
  ArrowRight,
  Clock,
  CheckCircle2,
  Coffee,
  Sun,
  Moon,
} from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { Badge, Card, SkeletonGrid, StatCard, statusTone } from '../../components/ui/Primitives';
import { HostelCampusIllustration } from '../../components/ui/BrandAssets';

function getCozyGreeting(): { title: string; subtitle: string; badge: string } {
  const hr = new Date().getHours();
  if (hr < 12) return { title: 'Fresh morning', subtitle: 'Hope you have a bright, productive day ahead on campus.', badge: 'Morning Brew' };
  if (hr < 17) return { title: 'Sunny afternoon', subtitle: 'Take a breather between lectures — your hostel hub is synced.', badge: 'Midday Pulse' };
  return { title: 'Cozy evening', subtitle: 'Settle in, check dinner specials, and wind down comfortably.', badge: 'Evening Glow' };
}

const MEAL_MOOD: Record<string, { bg: string; label: string; icon: React.ReactNode }> = {
  BREAKFAST: { bg: 'bg-gradient-to-br from-[#FFF9EC] to-[#FFF2D6] border-[#F3DCAB]', label: 'Morning Fuel', icon: <Sun className="h-3.5 w-3.5 text-[#C98114]" /> },
  LUNCH: { bg: 'bg-gradient-to-br from-[#F2FAF5] to-[#E5F6EC] border-[#C2E9D4]', label: 'Midday Spread', icon: <UtensilsCrossed className="h-3.5 w-3.5 text-success" /> },
  SNACKS: { bg: 'bg-gradient-to-br from-[#FFF4ED] to-[#FFE8D9] border-[#F8CFB9]', label: 'Chai & Crunch', icon: <Coffee className="h-3.5 w-3.5 text-accent" /> },
  DINNER: { bg: 'bg-gradient-to-br from-[#F4F6FC] to-[#EAEFFB] border-[#CFD9F2]', label: 'Comfort Dinner', icon: <Moon className="h-3.5 w-3.5 text-[#4A64B5]" /> },
};

export function StudentDashboard() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ['student-dashboard'],
    queryFn: () => apiRequest('/dashboard/student'),
  });

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const room = user?.studentProfile?.room;
  const greeting = getCozyGreeting();

  return (
    <div className="space-y-6">
      {/* Cozy Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-[#FAD8C7] bg-gradient-to-br from-[#FFF4EC] via-[#FFFBF7] to-[#EEF9F3] p-6 sm:p-8 shadow-card">
        <div className="grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone="accent">{greeting.badge}</Badge>
              <span className="text-muted">{todayFormatted}</span>
              <span className="text-muted">·</span>
              <Badge tone="success">
                {room ? `${room.floor.block.name} · Room ${room.roomNumber}` : 'Room Unassigned'}
              </Badge>
            </div>
            <h1 className="mt-3 font-display text-2xl font-bold text-charcoal sm:text-3xl lg:text-[34px]">
              {greeting.title}, {user?.fullName.split(' ')[0]}!
            </h1>
            <p className="mt-1.5 text-sm text-charcoal/75 max-w-xl">
              {greeting.subtitle} ({user?.studentProfile?.department} · Year {user?.studentProfile?.yearOfStudy} · {user?.studentProfile?.dietaryPreference})
            </p>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                to="/student/laundry"
                className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-accent-hover transition"
              >
                <Waves className="h-3.5 w-3.5" /> Check FairQueue
              </Link>
              <Link
                to="/student/facilities"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#FAD8C7] bg-white px-4 py-2.5 text-xs font-semibold text-charcoal hover:bg-[#FFF8F4] transition"
              >
                <CalendarCheck className="h-3.5 w-3.5 text-accent" /> Book Study / Court
              </Link>
              <Link
                to="/student/complaints"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-white px-4 py-2.5 text-xs font-semibold text-charcoal hover:bg-sand transition"
              >
                <Wrench className="h-3.5 w-3.5 text-[#B43E6B]" /> Log Maintenance
              </Link>
            </div>
          </div>

          <div className="hidden lg:block lg:col-span-4">
            <div className="rounded-2xl border border-white/90 bg-white/65 p-2 shadow-sm">
              <HostelCampusIllustration className="w-full h-36 object-contain" />
            </div>
          </div>
        </div>
      </div>

      {isLoading ? (
        <SkeletonGrid count={4} />
      ) : (
        <>
          {/* Colorful KPI Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              label="Laundry Queue"
              value={data?.laundrySummary?.[0] ? `#${data.laundrySummary[0].position}` : 'Idle'}
              hint={
                data?.laundrySummary?.[0]
                  ? `${data.laundrySummary[0].machineName} · ~${data.laundrySummary[0].estimatedWaitMinutes}m`
                  : 'No active queue entry'
              }
              icon={<Waves className="h-5 w-5" />}
              tone="ocean"
            />
            <StatCard
              label="Upcoming Bookings"
              value={data?.upcomingBookings?.length ?? 0}
              hint={data?.upcomingBookings?.[0] ? `Next: ${data.upcomingBookings[0].facility.name}` : 'No upcoming slots'}
              icon={<CalendarCheck className="h-5 w-5" />}
              tone="accent"
            />
            <StatCard
              label="Open Complaints"
              value={data?.openComplaints?.length ?? 0}
              hint={data?.openComplaints?.[0] ? data.openComplaints[0].ticketNumber : 'Everything running smoothly'}
              icon={<Wrench className="h-5 w-5" />}
              tone={data?.openComplaints?.length ? 'warning' : 'success'}
            />
            <StatCard
              label="Parcels Awaiting"
              value={data?.pendingParcels?.length ?? 0}
              hint={data?.pendingParcels?.[0] ? `${data.pendingParcels[0].courier} · ${data.pendingParcels[0].shelfLocation}` : 'No pending parcels'}
              icon={<Package className="h-5 w-5" />}
              tone="success"
            />
          </div>

          {/* Asymmetric Bento Grid */}
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left 7 cols */}
            <div className="space-y-6 lg:col-span-7">
              {/* Today's Mess Menu */}
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFE7DA] text-accent">
                      <UtensilsCrossed className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="font-display text-base font-bold text-charcoal">Today's Mess Spread</h2>
                      <p className="text-xs text-muted">{data?.todayDay} · Fresh from the hostel kitchen</p>
                    </div>
                  </div>
                  <Link to="/student/mess" className="text-xs font-semibold text-accent hover:underline flex items-center gap-1">
                    Attendance & Menu <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {(data?.todaysMess ?? []).map((meal: any) => {
                    const mood = MEAL_MOOD[meal.mealType] ?? MEAL_MOOD.LUNCH;
                    return (
                      <div key={meal.id} className={`rounded-2xl border p-4 ${mood.bg}`}>
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-charcoal">
                            {mood.icon} {meal.mealType}
                          </span>
                          <span className="text-[11px] font-medium text-charcoal/70 tabular-nums">~{meal.caloriesEst} kcal</span>
                        </div>
                        <p className="mt-0.5 text-[11px] font-medium text-charcoal/60">{mood.label}</p>
                        <p className="mt-2 text-xs leading-relaxed text-charcoal/85">{meal.items.join(' · ')}</p>
                      </div>
                    );
                  })}
                </div>
              </Card>

              {/* Important Notices */}
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FDF0F5] text-[#B43E6B]">
                      <Megaphone className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="font-display text-base font-bold text-charcoal">Hostel Notice Board</h2>
                      <p className="text-xs text-muted">Latest updates from your block warden</p>
                    </div>
                  </div>
                  <Link to="/student/notices" className="text-xs font-semibold text-accent hover:underline flex items-center gap-1">
                    All notices <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <div className="space-y-3">
                  {(data?.notices ?? []).map((n: any) => (
                    <div key={n.id} className="rounded-2xl border border-border bg-ivory/60 p-4 transition hover:bg-white">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={statusTone(n.priority)}>{n.category}</Badge>
                        <p className="text-sm font-semibold text-charcoal">{n.title}</p>
                      </div>
                      <p className="mt-1.5 text-xs text-muted line-clamp-2">{n.body}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Right 5 cols */}
            <div className="space-y-6 lg:col-span-5">
              {/* GreenHostel Widget */}
              <div className="rounded-2xl border border-[#C5EBD9] bg-gradient-to-br from-[#EFFAF4] via-white to-[#E6F7EE] p-6 shadow-card">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D7F2E5] text-success">
                      <Leaf className="h-5 w-5" />
                    </div>
                    <div>
                      <h2 className="font-display text-base font-bold text-charcoal">GreenHostel Score</h2>
                      <p className="text-xs text-muted">Active pledges: {data?.sustainability?.myChallengesCount ?? 0}</p>
                    </div>
                  </div>
                  <span className="font-display text-3xl font-bold text-success tabular-nums">
                    {data?.sustainability?.score ?? 0}
                    <span className="text-sm font-normal text-muted">/100</span>
                  </span>
                </div>
                <div className="mt-3 h-2 w-full rounded-full bg-white/80 overflow-hidden border border-[#C5EBD9]">
                  <div className="h-full rounded-full bg-success" style={{ width: `${data?.sustainability?.score ?? 0}%` }} />
                </div>
                <p className="mt-3 text-xs text-charcoal/80">
                  Water change: <strong>{data?.sustainability?.waterChangePct ?? 0}%</strong> · Electricity:{' '}
                  <strong>{data?.sustainability?.electricityChangePct ?? 0}%</strong>
                </p>
                <Link to="/student/green" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-success hover:underline">
                  Explore utility charts & eco pledges <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {/* Upcoming Events */}
              <Card className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FFF1EB] text-accent">
                      <Sparkles className="h-4 w-4" />
                    </div>
                    <h2 className="font-display text-base font-bold text-charcoal">Campus Gatherings</h2>
                  </div>
                  <Link to="/student/events" className="text-xs font-semibold text-accent hover:underline">Explore</Link>
                </div>
                <div className="space-y-2.5">
                  {(data?.upcomingEvents ?? []).map((ev: any) => (
                    <div key={ev.id} className="flex items-center justify-between rounded-xl border border-[#F2D3DF] bg-[#FDF7FA] px-3.5 py-2.5">
                      <div>
                        <p className="text-sm font-semibold text-charcoal">{ev.title}</p>
                        <p className="text-xs text-muted">
                          {new Date(ev.startTime).toLocaleDateString()} · {ev.location}
                        </p>
                      </div>
                      <Badge tone="berry">{ev.registrations?.length ?? 0}/{ev.capacity}</Badge>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Reminders & Activity Feed */}
              <Card className="p-6">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-accent" />
                    <h2 className="font-display text-base font-bold text-charcoal">Cozy Checklist & Alerts</h2>
                  </div>
                  <Link to="/student/reminders" className="text-xs font-semibold text-accent hover:underline">Manage</Link>
                </div>
                <div className="space-y-2">
                  {(data?.reminders ?? []).map((r: any) => (
                    <div key={r.id} className="flex items-center gap-2.5 rounded-xl border border-border bg-ivory/50 px-3 py-2 text-xs">
                      <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" />
                      <span className="font-medium text-charcoal flex-1 truncate">{r.title}</span>
                      <span className="text-muted tabular-nums">
                        {new Date(r.dueAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))}
                  {(data?.notifications ?? []).slice(0, 3).map((n: any) => (
                    <Link
                      key={n.id}
                      to={n.link}
                      className="block rounded-xl border border-[#FAD8C7]/70 bg-[#FFF9F5] px-3 py-2 text-xs hover:bg-[#FFF1EB] transition"
                    >
                      <p className="font-semibold text-charcoal">{n.title}</p>
                      <p className="text-muted truncate">{n.message}</p>
                    </Link>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
