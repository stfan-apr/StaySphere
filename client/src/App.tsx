import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AppShell } from './components/layout/AppShell';
import { ToastContainer } from './components/ui/ToastContainer';
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { StudentDashboard } from './pages/student/StudentDashboard';
import { LaundryPage } from './pages/student/LaundryPage';
import { FacilitiesPage } from './pages/student/FacilitiesPage';
import { ComplaintsPage } from './pages/student/ComplaintsPage';
import { ParcelsPage, ResourcesPage } from './pages/student/ParcelsAndResourcesPages';
import { MessPage } from './pages/student/MessPage';
import { NoticesPage } from './pages/student/NoticesPage';
import { LostFoundPage, MarketplacePage } from './pages/student/LostFoundAndMarketPages';
import { EventsPage, PollsPage, StudyPartnerPage, SuggestionsPage } from './pages/student/CommunityPages';
import { GreenHostelPage, SafetyPage } from './pages/student/GreenAndSafetyPages';
import { ActivityPage, ProfilePage, RemindersPage, SettingsPage } from './pages/student/AccountAndRemindersPages';
import { AdminAnalyticsPage, AdminDashboard } from './pages/admin/AdminDashboardAndAnalytics';
import {
  AdminBlocksPage,
  AdminFacilitiesPage,
  AdminLaundryPage,
  AdminResourcesPage,
  AdminStudentsPage,
} from './pages/admin/AdminHostelMgmtPages';
import {
  AdminBookingsPage,
  AdminComplaintsPage,
  AdminParcelsPage,
  AdminStaffPage,
} from './pages/admin/AdminOperationsPages';
import {
  AdminAuditLogsPage,
  AdminEventsPage,
  AdminLostFoundPage,
  AdminMarketplacePage,
  AdminMessPage,
  AdminNoticesPage,
  AdminReportsPage,
  AdminSafetyDirectoryPage,
  AdminSettingsPage,
  AdminSustainabilityPage,
  AdminUtilitiesPage,
} from './pages/admin/AdminServicesAndGovPages';
import { StaffDashboard } from './pages/staff/StaffDashboard';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 15_000 },
  },
});

function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: Array<'STUDENT' | 'ADMIN' | 'STAFF'>;
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-ivory flex items-center justify-center text-sm text-muted">
        Loading StaySphere workspace...
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={user.dashboardRoute} replace />;
  }
  return <AppShell>{children}</AppShell>;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />

            {/* Student Experience */}
            <Route path="/student/dashboard" element={<ProtectedRoute allowedRoles={['STUDENT']}><StudentDashboard /></ProtectedRoute>} />
            <Route path="/student/laundry" element={<ProtectedRoute allowedRoles={['STUDENT']}><LaundryPage /></ProtectedRoute>} />
            <Route path="/student/facilities" element={<ProtectedRoute allowedRoles={['STUDENT']}><FacilitiesPage /></ProtectedRoute>} />
            <Route path="/student/resources" element={<ProtectedRoute allowedRoles={['STUDENT']}><ResourcesPage /></ProtectedRoute>} />
            <Route path="/student/complaints" element={<ProtectedRoute allowedRoles={['STUDENT']}><ComplaintsPage /></ProtectedRoute>} />
            <Route path="/student/parcels" element={<ProtectedRoute allowedRoles={['STUDENT']}><ParcelsPage /></ProtectedRoute>} />
            <Route path="/student/mess" element={<ProtectedRoute allowedRoles={['STUDENT']}><MessPage /></ProtectedRoute>} />
            <Route path="/student/notices" element={<ProtectedRoute allowedRoles={['STUDENT']}><NoticesPage /></ProtectedRoute>} />
            <Route path="/student/lost-found" element={<ProtectedRoute allowedRoles={['STUDENT']}><LostFoundPage /></ProtectedRoute>} />
            <Route path="/student/marketplace" element={<ProtectedRoute allowedRoles={['STUDENT']}><MarketplacePage /></ProtectedRoute>} />
            <Route path="/student/events" element={<ProtectedRoute allowedRoles={['STUDENT']}><EventsPage /></ProtectedRoute>} />
            <Route path="/student/study-partners" element={<ProtectedRoute allowedRoles={['STUDENT']}><StudyPartnerPage /></ProtectedRoute>} />
            <Route path="/student/suggestions" element={<ProtectedRoute allowedRoles={['STUDENT']}><SuggestionsPage /></ProtectedRoute>} />
            <Route path="/student/polls" element={<ProtectedRoute allowedRoles={['STUDENT']}><PollsPage /></ProtectedRoute>} />
            <Route path="/student/green" element={<ProtectedRoute allowedRoles={['STUDENT']}><GreenHostelPage /></ProtectedRoute>} />
            <Route path="/student/safety" element={<ProtectedRoute allowedRoles={['STUDENT']}><SafetyPage /></ProtectedRoute>} />
            <Route path="/student/reminders" element={<ProtectedRoute allowedRoles={['STUDENT']}><RemindersPage /></ProtectedRoute>} />
            <Route path="/student/profile" element={<ProtectedRoute allowedRoles={['STUDENT']}><ProfilePage /></ProtectedRoute>} />
            <Route path="/student/activity" element={<ProtectedRoute allowedRoles={['STUDENT']}><ActivityPage /></ProtectedRoute>} />
            <Route path="/student/settings" element={<ProtectedRoute allowedRoles={['STUDENT']}><SettingsPage /></ProtectedRoute>} />

            {/* Administrator Experience */}
            <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/analytics" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminAnalyticsPage /></ProtectedRoute>} />
            <Route path="/admin/students" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminStudentsPage /></ProtectedRoute>} />
            <Route path="/admin/blocks" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminBlocksPage /></ProtectedRoute>} />
            <Route path="/admin/facilities" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminFacilitiesPage /></ProtectedRoute>} />
            <Route path="/admin/laundry-machines" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminLaundryPage mode="MACHINES" /></ProtectedRoute>} />
            <Route path="/admin/resources" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminResourcesPage /></ProtectedRoute>} />
            <Route path="/admin/queues" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminLaundryPage mode="QUEUES" /></ProtectedRoute>} />
            <Route path="/admin/bookings" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminBookingsPage /></ProtectedRoute>} />
            <Route path="/admin/complaints" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminComplaintsPage /></ProtectedRoute>} />
            <Route path="/admin/staff" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminStaffPage /></ProtectedRoute>} />
            <Route path="/admin/parcels" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminParcelsPage /></ProtectedRoute>} />
            <Route path="/admin/mess" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminMessPage /></ProtectedRoute>} />
            <Route path="/admin/notices" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminNoticesPage /></ProtectedRoute>} />
            <Route path="/admin/lost-found" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminLostFoundPage /></ProtectedRoute>} />
            <Route path="/admin/marketplace" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminMarketplacePage /></ProtectedRoute>} />
            <Route path="/admin/events" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminEventsPage /></ProtectedRoute>} />
            <Route path="/admin/utilities" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminUtilitiesPage /></ProtectedRoute>} />
            <Route path="/admin/sustainability" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminSustainabilityPage /></ProtectedRoute>} />
            <Route path="/admin/safety-directory" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminSafetyDirectoryPage /></ProtectedRoute>} />
            <Route path="/admin/emergency" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminNoticesPage emergencyMode /></ProtectedRoute>} />
            <Route path="/admin/reports" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminReportsPage /></ProtectedRoute>} />
            <Route path="/admin/audit-logs" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminAuditLogsPage /></ProtectedRoute>} />
            <Route path="/admin/settings" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminSettingsPage /></ProtectedRoute>} />

            {/* Optional Staff Experience */}
            <Route path="/staff/dashboard" element={<ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}><StaffDashboard /></ProtectedRoute>} />
            <Route path="/staff/complaints" element={<ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}><StaffDashboard /></ProtectedRoute>} />
            <Route path="/staff/parcels" element={<ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}><StaffDashboard /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ToastContainer />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
