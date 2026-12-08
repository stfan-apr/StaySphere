import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Waves,
  CalendarCheck,
  Wrench,
  UtensilsCrossed,
  Leaf,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  Package,
  BarChart3,
  HeartHandshake,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { HostelCampusIllustration, StaySphereLogo } from '../../components/ui/BrandAssets';

export function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen text-charcoal">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-border bg-ivory/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <StaySphereLogo size={38} className="shadow-sm rounded-xl" />
            <div>
              <span className="font-display text-lg font-bold tracking-tight">StaySphere</span>
              <span className="hidden sm:inline-block ml-2 rounded-full border border-[#FFD8C7] bg-[#FFF1EB] px-2.5 py-0.5 text-[11px] font-semibold text-[#D9531E]">
                Cozy Smart Hostel OS
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-muted">
            <a href="#features" className="hover:text-charcoal transition">Modules</a>
            <a href="#how-it-works" className="hover:text-charcoal transition">How it works</a>
            <a href="#benefits" className="hover:text-charcoal transition">For Campus</a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                to={user.dashboardRoute}
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-hover transition"
              >
                Open Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login?role=ADMIN"
                  className="hidden sm:inline-flex items-center rounded-xl border border-border bg-white px-4 py-2 text-sm font-medium text-charcoal hover:bg-sand transition"
                >
                  Admin Console
                </Link>
                <Link
                  to="/login?role=STUDENT"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-accent-hover transition"
                >
                  Student Login <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Cozy Hero Section */}
      <section className="mx-auto max-w-7xl px-4 pt-10 pb-16 sm:px-6 lg:px-8 lg:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#FFD8C7] bg-[#FFF1EB] px-3.5 py-1 text-xs font-semibold text-[#D9531E]">
              <Sparkles className="h-3.5 w-3.5" />
              Your Hostel. Smarter. Simpler. Connected.
            </div>
            <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-charcoal sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              A Smarter, Warmer Way to Experience Hostel Life.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
              One welcoming digital home for laundry queues, study & sports spaces, mess meals, maintenance tickets, parcels, and a thriving campus community.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/login?role=STUDENT"
                className="inline-flex items-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-accent-hover transition"
              >
                Enter Student Home <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login?role=ADMIN"
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-white px-6 py-3 text-sm font-semibold text-charcoal hover:bg-sand transition"
              >
                Warden & Admin Console
              </Link>
            </div>

            <div className="mt-10 border-t border-border pt-6">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Sample Campus Benchmark Metrics (Demo Environment)
              </p>
              <div className="mt-3 grid grid-cols-3 gap-4">
                <div className="rounded-2xl border border-[#FAD8C7] bg-white/80 p-3">
                  <p className="font-display text-2xl font-bold text-accent tabular-nums">100%</p>
                  <p className="text-xs text-muted">FIFO FairQueue transparency</p>
                </div>
                <div className="rounded-2xl border border-[#C5EBD9] bg-white/80 p-3">
                  <p className="font-display text-2xl font-bold text-success tabular-nums">16+</p>
                  <p className="text-xs text-muted">Connected hostel modules</p>
                </div>
                <div className="rounded-2xl border border-[#CBE3F4] bg-white/80 p-3">
                  <p className="font-display text-2xl font-bold text-[#1E6D9B] tabular-nums">&lt; 24h</p>
                  <p className="text-xs text-muted">Automated SLA escalation</p>
                </div>
              </div>
            </div>
          </div>

          {/* Cozy Campus Visual + Floating Preview */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-[#F4D5C6] bg-gradient-to-br from-[#FFF5EE] via-white to-[#EEF9F3] p-5 sm:p-6 shadow-elevated">
              <div className="flex items-center justify-between border-b border-border/80 pb-3.5">
                <div className="flex items-center gap-2">
                  <StaySphereLogo size={24} />
                  <span className="text-xs font-semibold text-charcoal">Cedar & Maple Hostel Hub</span>
                </div>
                <span className="rounded-full border border-[#C5EBD9] bg-[#E9F7F1] px-2.5 py-0.5 text-[11px] font-semibold text-[#217A56]">
                  Live Sample Preview
                </span>
              </div>

              <div className="my-3 rounded-2xl bg-gradient-to-b from-[#FFF9F4] to-[#F3FAF6] p-3 border border-border/60">
                <HostelCampusIllustration className="w-full h-40 object-contain" />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#CBE3F4] bg-[#F5FAFE] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#1E6D9B]">FairQueue · Washer A1</span>
                    <Waves className="h-4 w-4 text-[#2382B8]" />
                  </div>
                  <p className="mt-1.5 font-display text-xl font-bold text-charcoal">Position #2</p>
                  <p className="mt-0.5 text-xs text-muted">~27 mins remaining · Cozy reminder set</p>
                </div>

                <div className="rounded-2xl border border-[#C5EBD9] bg-[#F2FAF6] p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#217A56]">Parcel Gatehouse</span>
                    <Package className="h-4 w-4 text-success" />
                  </div>
                  <p className="mt-1.5 font-display text-xl font-bold text-charcoal">1 Parcel Ready</p>
                  <p className="mt-0.5 text-xs text-muted">BlueDart · Rack B, Shelf 3</p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-[#C5EBD9] bg-white p-3 text-center">
                  <p className="text-[11px] text-muted">GreenHostel</p>
                  <p className="mt-0.5 font-display text-lg font-bold text-success tabular-nums">84/100</p>
                </div>
                <div className="rounded-xl border border-[#FAD8C7] bg-white p-3 text-center">
                  <p className="text-[11px] text-muted">Badminton</p>
                  <p className="mt-0.5 font-display text-lg font-bold text-accent tabular-nums">18:00</p>
                </div>
                <div className="rounded-xl border border-[#F4DEB3] bg-white p-3 text-center">
                  <p className="text-[11px] text-muted">Evening Chai</p>
                  <p className="mt-0.5 font-display text-lg font-bold text-[#A86F15]">17:00</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Colorful Modules Grid */}
      <section id="features" className="border-t border-border bg-white/85 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-accent">Ecosystem Modules</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-charcoal">
              Every corner of hostel life, thoughtfully crafted
            </h2>
            <p className="mt-2 text-sm text-muted">
              Each module brings its own calming color mood, clear status cues, and instant persistence.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: <Waves className="h-5 w-5 text-[#2382B8]" />, bg: 'bg-[#F3F9FD] border-[#CBE3F4]', badge: 'bg-white text-[#1E6D9B]', title: 'FairQueue Laundry', desc: 'Deterministic FIFO queues, cycle-based wait estimates, duplicate prevention, and grace-window management.' },
              { icon: <CalendarCheck className="h-5 w-5 text-accent" />, bg: 'bg-[#FFF5EF] border-[#FAD8C7]', badge: 'bg-white text-[#D9531E]', title: 'Facility Reservations', desc: 'Transactional conflict-free bookings for study rooms, badminton courts, gym slots, and common lounges.' },
              { icon: <Wrench className="h-5 w-5 text-[#B43E6B]" />, bg: 'bg-[#FDF4F8] border-[#F2D3DF]', badge: 'bg-white text-[#B43E6B]', title: 'HostelPulse Maintenance', desc: 'Photo-backed tickets, staff assignment, full status timelines, and automatic SLA overdue escalation.' },
              { icon: <UtensilsCrossed className="h-5 w-5 text-[#B87711]" />, bg: 'bg-[#FEF9EE] border-[#F4DEB3]', badge: 'bg-white text-[#A86F15]', title: 'Mess & Demand Forecasting', desc: 'Weekly menus, private meal attendance toggles, aggregate kitchen demand estimates, and waste feedback.' },
              { icon: <Leaf className="h-5 w-5 text-success" />, bg: 'bg-[#F1FAF5] border-[#C5EBD9]', badge: 'bg-white text-[#217A56]', title: 'GreenHostel Sustainability', desc: 'Verified manual utility tracking, leak reporting, conservation challenges, and transparent scoring.' },
              { icon: <BarChart3 className="h-5 w-5 text-charcoal" />, bg: 'bg-[#F6F5F1] border-[#DFDDD6]', badge: 'bg-white text-charcoal', title: 'Centralized Admin Analytics', desc: 'Real-time operational KPIs, block comparisons, CSV exports, and immutable administrative audit logs.' },
            ].map((item) => (
              <div key={item.title} className={`rounded-2xl border p-6 transition hover:-translate-y-0.5 hover:shadow-elevated ${item.bg}`}>
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl border border-border/60 shadow-sm ${item.badge}`}>
                  {item.icon}
                </div>
                <h3 className="mt-4 font-display text-base font-bold text-charcoal">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-charcoal/75">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2" id="benefits">
          <div className="rounded-3xl border border-[#FAD8C7] bg-gradient-to-br from-[#FFF7F2] to-white p-8 shadow-card">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFE7DA] px-3 py-1 text-xs font-semibold text-[#D9531E]">
              <HeartHandshake className="h-3.5 w-3.5" /> For Residents
            </span>
            <h3 className="mt-4 font-display text-2xl font-bold text-charcoal">Calm, neighborly campus living</h3>
            <ul className="mt-5 space-y-3 text-sm text-charcoal/85">
              {[
                'Join laundry queues from your desk and walk down only when your turn arrives.',
                'Check real-time slot availability before heading to the badminton court or study pod.',
                'Track parcel arrivals, mess specials, lost items, and study partners in one cozy hub.',
                'Privacy-first design: meal attendance & contact info are never exposed publicly.',
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-border bg-charcoal p-8 text-white shadow-card">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-coral">
              <ShieldCheck className="h-3.5 w-3.5" /> For Wardens & Admins
            </span>
            <h3 className="mt-4 font-display text-2xl font-bold">Operational clarity with full accountability</h3>
            <ul className="mt-5 space-y-3 text-sm text-white/85">
              {[
                'Separate administrator console with strict server-side role enforcement.',
                'One-click SLA escalation sweep for overdue maintenance tickets.',
                'Targeted block, floor, or room notices with mandatory emergency acknowledgement.',
                'Exportable CSV operational reports and verified audit trails.',
              ].map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-coral" />
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <footer className="border-t border-border bg-white py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <StaySphereLogo size={32} />
            <div>
              <p className="font-display text-base font-bold text-charcoal">StaySphere</p>
              <p className="text-xs text-muted">Your Hostel. Smarter. Simpler. Connected.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-5 text-xs text-muted">
            <Link to="/login?role=STUDENT" className="hover:text-charcoal">Student Portal</Link>
            <Link to="/login?role=ADMIN" className="hover:text-charcoal">Admin Console</Link>
            <Link to="/login?role=STAFF" className="hover:text-charcoal">Staff Workbench</Link>
            <span>Residential Office · Campus West Wing</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
