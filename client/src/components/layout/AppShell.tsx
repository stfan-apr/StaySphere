import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Waves,
  CalendarCheck,
  Boxes,
  Wrench,
  Package,
  UtensilsCrossed,
  Megaphone,
  SearchCheck,
  ShoppingBag,
  Sparkles,
  BookOpenCheck,
  Lightbulb,
  BarChart3,
  Leaf,
  ShieldAlert,
  Bell,
  User,
  History,
  Settings,
  LogOut,
  Users,
  Building2,
  ClipboardList,
  UserCog,
  Gauge,
  FileSpreadsheet,
  FileClock,
  Siren,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { StaySphereLogo } from '../ui/BrandAssets';

interface NavGroup {
  label: string;
  items: { to: string; label: string; icon: React.ReactNode }[];
}

const STUDENT_NAV: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ to: '/student/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> }],
  },
  {
    label: 'Hostel Services',
    items: [
      { to: '/student/laundry', label: 'Laundry Queue', icon: <Waves className="h-4 w-4" /> },
      { to: '/student/facilities', label: 'Facility Booking', icon: <CalendarCheck className="h-4 w-4" /> },
      { to: '/student/resources', label: 'Shared Resources', icon: <Boxes className="h-4 w-4" /> },
      { to: '/student/complaints', label: 'Complaint Management', icon: <Wrench className="h-4 w-4" /> },
      { to: '/student/parcels', label: 'Parcel Tracker', icon: <Package className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Daily Life',
    items: [
      { to: '/student/mess', label: 'Mess and Food', icon: <UtensilsCrossed className="h-4 w-4" /> },
      { to: '/student/notices', label: 'Digital Notice Board', icon: <Megaphone className="h-4 w-4" /> },
      { to: '/student/lost-found', label: 'Lost and Found', icon: <SearchCheck className="h-4 w-4" /> },
      { to: '/student/marketplace', label: 'Student Marketplace', icon: <ShoppingBag className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Community',
    items: [
      { to: '/student/events', label: 'Events and Activities', icon: <Sparkles className="h-4 w-4" /> },
      { to: '/student/study-partners', label: 'Study Partner', icon: <BookOpenCheck className="h-4 w-4" /> },
      { to: '/student/suggestions', label: 'Student Suggestions', icon: <Lightbulb className="h-4 w-4" /> },
      { to: '/student/polls', label: 'Polls', icon: <BarChart3 className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Wellbeing',
    items: [
      { to: '/student/green', label: 'Green Hostel', icon: <Leaf className="h-4 w-4" /> },
      { to: '/student/safety', label: 'Safety and Emergency', icon: <ShieldAlert className="h-4 w-4" /> },
      { to: '/student/reminders', label: 'Reminders', icon: <Bell className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/student/profile', label: 'My Profile', icon: <User className="h-4 w-4" /> },
      { to: '/student/activity', label: 'My Activity', icon: <History className="h-4 w-4" /> },
      { to: '/student/settings', label: 'Settings', icon: <Settings className="h-4 w-4" /> },
    ],
  },
];

const ADMIN_NAV: NavGroup[] = [
  {
    label: 'Overview',
    items: [
      { to: '/admin/dashboard', label: 'Admin Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
      { to: '/admin/analytics', label: 'Analytics', icon: <BarChart3 className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Hostel Management',
    items: [
      { to: '/admin/students', label: 'Students and Residents', icon: <Users className="h-4 w-4" /> },
      { to: '/admin/blocks', label: 'Hostel Blocks and Floors', icon: <Building2 className="h-4 w-4" /> },
      { to: '/admin/facilities', label: 'Facilities', icon: <CalendarCheck className="h-4 w-4" /> },
      { to: '/admin/laundry-machines', label: 'Laundry Machines', icon: <Waves className="h-4 w-4" /> },
      { to: '/admin/resources', label: 'Shared Resources', icon: <Boxes className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/admin/queues', label: 'Queue Management', icon: <ClipboardList className="h-4 w-4" /> },
      { to: '/admin/bookings', label: 'Booking Management', icon: <CalendarCheck className="h-4 w-4" /> },
      { to: '/admin/complaints', label: 'Complaint Management', icon: <Wrench className="h-4 w-4" /> },
      { to: '/admin/staff', label: 'Staff Management', icon: <UserCog className="h-4 w-4" /> },
      { to: '/admin/parcels', label: 'Parcel Management', icon: <Package className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Student Services',
    items: [
      { to: '/admin/mess', label: 'Mess Management', icon: <UtensilsCrossed className="h-4 w-4" /> },
      { to: '/admin/notices', label: 'Notices & Announcements', icon: <Megaphone className="h-4 w-4" /> },
      { to: '/admin/lost-found', label: 'Lost & Found Moderation', icon: <SearchCheck className="h-4 w-4" /> },
      { to: '/admin/marketplace', label: 'Marketplace Moderation', icon: <ShoppingBag className="h-4 w-4" /> },
      { to: '/admin/events', label: 'Events Management', icon: <Sparkles className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Sustainability & Safety',
    items: [
      { to: '/admin/utilities', label: 'Utility Monitoring', icon: <Gauge className="h-4 w-4" /> },
      { to: '/admin/sustainability', label: 'Sustainability Management', icon: <Leaf className="h-4 w-4" /> },
      { to: '/admin/safety-directory', label: 'Safety Directory', icon: <ShieldAlert className="h-4 w-4" /> },
      { to: '/admin/emergency', label: 'Emergency Announcements', icon: <Siren className="h-4 w-4" /> },
    ],
  },
  {
    label: 'Administration',
    items: [
      { to: '/admin/reports', label: 'Reports and Exports', icon: <FileSpreadsheet className="h-4 w-4" /> },
      { to: '/admin/audit-logs', label: 'Audit Logs', icon: <FileClock className="h-4 w-4" /> },
      { to: '/admin/settings', label: 'System Settings', icon: <Settings className="h-4 w-4" /> },
    ],
  },
];

const STAFF_NAV: NavGroup[] = [
  {
    label: 'Staff Operations',
    items: [
      { to: '/staff/dashboard', label: 'Staff Workbench', icon: <LayoutDashboard className="h-4 w-4" /> },
      { to: '/staff/complaints', label: 'Assigned Tickets', icon: <Wrench className="h-4 w-4" /> },
      { to: '/staff/parcels', label: 'Parcel Desk', icon: <Package className="h-4 w-4" /> },
    ],
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navGroups = user?.role === 'ADMIN' ? ADMIN_NAV : user?.role === 'STAFF' ? STAFF_NAV : STUDENT_NAV;

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderNavContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between border-b border-border px-4">
        <Link to={user?.dashboardRoute || '/'} className="flex items-center gap-2.5" onClick={() => setMobileOpen(false)}>
          <StaySphereLogo size={36} className="shrink-0 shadow-sm rounded-xl" />
          {(!collapsed || isMobile) && (
            <div>
              <span className="font-display text-base font-bold text-charcoal">StaySphere</span>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-accent">
                {user?.role === 'ADMIN' ? 'Admin Console' : user?.role === 'STAFF' ? 'Staff Portal' : 'Hostel Home'}
              </span>
            </div>
          )}
        </Link>
        {!isMobile ? (
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="hidden lg:inline-flex rounded-lg p-1.5 text-muted hover:bg-sand hover:text-charcoal"
            aria-label="Toggle sidebar"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        ) : (
          <button
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-muted hover:bg-sand hover:text-charcoal"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {navGroups.map((group) => (
          <div key={group.label}>
            {(!collapsed || isMobile) && (
              <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted/80">
                {group.label}
              </p>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  title={collapsed && !isMobile ? item.label : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-[#FFF1EB] text-[#D9531E] font-semibold'
                        : 'text-charcoal/80 hover:bg-sand hover:text-charcoal'
                    } ${collapsed && !isMobile ? 'justify-center' : ''}`
                  }
                >
                  <span className="shrink-0">{item.icon}</span>
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-border p-3">
        <button
          onClick={handleLogout}
          className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium text-danger transition hover:bg-[#FCECEB] ${
            collapsed && !isMobile ? 'justify-center' : ''
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-ivory flex">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-border bg-white transition-all duration-200 sticky top-0 h-screen ${
          collapsed ? 'w-[74px]' : 'w-64'
        }`}
      >
        {renderNavContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-charcoal/40 backdrop-blur-[1px]" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-white h-full shadow-elevated">
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-ivory/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-border bg-white p-2 text-charcoal lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-[#EAE8E2] bg-white/80 px-3 py-1 text-xs text-charcoal/80">
              <span className="inline-block h-2 w-2 rounded-full bg-success" />
              <span>Your Hostel. Smarter. Simpler. Connected.</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {user?.role === 'STUDENT' && (
              <Link
                to="/student/reminders"
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-white text-charcoal transition hover:bg-sand"
                title="Notifications & Reminders"
              >
                <Bell className="h-4 w-4" />
              </Link>
            )}
            <div className="flex items-center gap-2.5 rounded-full border border-border bg-white py-1 pl-1.5 pr-3">
              <div
                className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold text-white"
                style={{ backgroundColor: user?.avatarColor || '#FF7138' }}
              >
                {user?.fullName?.charAt(0) || 'U'}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-charcoal leading-none">{user?.fullName}</p>
                <p className="mt-0.5 text-[10px] text-muted leading-none">{user?.displayBadge}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 lg:px-8 animate-enter">
          {children}
        </main>
      </div>
    </div>
  );
}
