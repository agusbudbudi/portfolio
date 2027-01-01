import React, { lazy, Suspense, useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import {
  resolveDashboardView, selectDashboardView, useDashboardViewStore, viewForPath, type DashboardView,
} from '../../../store/useDashboardViewStore';
import { useMentorProfileStore } from '../../../store/useMentorProfileStore';
import { Snackbar } from '../components/shared/Snackbar';
import { ConfirmationDialog } from '../components/shared/ConfirmationDialog';
import Seo from '../../../components/common/Seo';
import LoadingState from '../../../components/common/LoadingState';

// Separate chunks: members never download the admin screens, admins only get
// the member dashboard when they switch to it.
const AdminDashboard = lazy(() => import('../components/shared/AdminDashboard'));
const MemberDashboard = lazy(() => import('../components/shared/MemberDashboard'));

// Sections that only exist in the user (member) view. Links from the public
// pages (course/simulator headers, onboarding) point here, so an admin who
// follows one lands in the user view instead of the admin home.
const USER_ONLY_SECTIONS = new Set(['courses', 'simulator', 'booking', 'mentor', 'reviews']);

const AdminPage: React.FC = () => {
  const { token, user } = useAdminAuthStore();
  const picked = useDashboardViewStore(selectDashboardView);
  const forceView = useDashboardViewStore((s) => s.forceView);
  const mentorLoading = useMentorProfileStore((s) => s.loading);
  const verifiedMentor = useMentorProfileStore((s) => s.mentor?.verificationStatus === 'verified');
  const location = useLocation();

  const isAdmin = !!user?.roles.includes('admin');
  // Mentor view: a verified mentor (or a mentor role); while the profile is
  // still loading, a saved "mentor" pick is trusted so the view doesn't flicker.
  const mayMentor = verifiedMentor || !!user?.roles.includes('mentor') || (mentorLoading && picked === 'mentor');
  // Order = default when nothing was picked: admins land on admin, everyone else on user.
  const allowed: DashboardView[] = [...(isAdmin ? ['admin' as const] : []), 'user', ...(mayMentor ? ['mentor' as const] : [])];
  const section = location.pathname.replace(/^\/dashboard\/?/, '').split('/')[0];
  // A link that belongs to one view opens it (mentor review link → mentor,
  // learning pages → user); an admin following any user-only link leaves the admin view.
  const pathView = viewForPath(location.pathname) ?? (isAdmin && USER_ONLY_SECTIONS.has(section) && resolveDashboardView(picked, allowed) === 'admin' ? 'user' : null);
  const view = resolveDashboardView(pathView ?? picked, allowed);

  // Keep a forced view while the person moves around that view's sidebar.
  // Keyed on the path's view, not on `view`: picking another view from the
  // profile menu navigates to /dashboard in a transition after the change has
  // committed, and re-checking on that commit would flip them straight back.
  useEffect(() => {
    if (pathView && useDashboardViewStore.getState().override !== pathView && selectDashboardView(useDashboardViewStore.getState()) !== pathView) forceView(pathView);
  }, [pathView, forceView]);

  if (!token || !user) {
    const redirectTarget = `${location.pathname}${location.search}`;
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirectTarget)}`} replace />;
  }

  const showAdmin = view === 'admin';

  return (
    <div className="min-h-screen bg-ld-cloud font-ld-sans">
      <Seo
        path="/dashboard"
        title={showAdmin ? 'Admin Dashboard | Mentor.QA' : 'Dashboard | Mentor.QA'}
        description={showAdmin ? 'Dashboard admin mentoring QA.' : 'Dashboard Mentor.QA: QA Simulator, portfolio, dan mentoring.'}
        noindex
      />
      {/* key: remount on switch so each view starts from its own fresh state. */}
      <Suspense fallback={<LoadingState label="Memuat dashboard…" className="min-h-screen" />}>
        {showAdmin ? <AdminDashboard key="admin" /> : <MemberDashboard key={view} mode={view === 'mentor' ? 'mentor' : 'user'} />}
      </Suspense>
      <Snackbar />
      <ConfirmationDialog />
    </div>
  );
};

export default AdminPage;
