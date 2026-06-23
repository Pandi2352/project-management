import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './services/queryClient';
import { getSavedTheme, applyTheme } from './utils/theme';
import { getSavedFont, applyFont } from './utils/font';
import { BaseLayout } from './components/layout/BaseLayout';
import { ProjectsPage } from './pages/projects/ProjectsPage';
import { ProjectTrackingPage } from './pages/projects/ProjectTrackingPage';
import { UsersPage } from './pages/users/UsersPage';
import { RolesPage } from './pages/roles/RolesPage';
import { ContactsPage } from './pages/contacts/ContactsPage';
import { SettingsPage } from './pages/settings/SettingsPage';
import { TeamsPage } from './pages/teams/TeamsPage';
import { TechTalkPage } from './pages/tech-talk/TechTalkPage';
import { KudosPage } from './pages/kudos/KudosPage';
import { LoginPage } from './pages/auth/LoginPage';
import { DashboardPage } from './pages/dashboard/DashboardPage';
import { AnalyticsPage } from './pages/analytics/AnalyticsPage';
import { NotificationsPage } from './pages/notifications/NotificationsPage';
import { FiltersPage } from './pages/filters/FiltersPage';
import { AcceptInvitePage } from './pages/auth/AcceptInvitePage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage';
import { ProfilePage } from './pages/profile/ProfilePage';
import { ToastProvider } from './components/common/toast/ToastContext';
import { Toaster } from './components/common/toast/Toaster';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { RequireAuth } from './components/auth/RequireAuth';
import { Sparkles, ArrowRight } from 'lucide-react';

interface UnderConstructionProps {
  title: string;
}

function UnderConstruction({ title }: UnderConstructionProps) {
  const navigate = useNavigate();
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="bg-blue-50 text-blue-600 p-4 rounded-full mb-4 animate-bounce border border-blue-100">
        <Sparkles className="h-8 w-8" />
      </div>
      <h2 className="text-2xl font-bold text-slate-800 tracking-tight mb-2">
        {title} Module Under Construction
      </h2>
      <p className="text-slate-500 max-w-md text-sm mb-6 leading-relaxed">
        We are working hard to build the <span className="font-bold text-slate-700">"{title}"</span> view. Click the button below to return to the active Projects dashboard.
      </p>
      <button
        onClick={() => navigate('/projects')}
        className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-md text-sm transition-all cursor-pointer"
      >
        Go to Projects Dashboard
        <ArrowRight className="h-4 w-4" />
      </button>
    </div>
  );
}

/** Authenticated app shell (navbar + sidebar) rendered around the routed page. */
function ProtectedLayout() {
  return (
    <RequireAuth>
      <BaseLayout>
        <Outlet />
      </BaseLayout>
    </RequireAuth>
  );
}

/** Applies user preferences (theme, font) from the authenticated user or falls
 *  back to localStorage. Renders nothing — just a side-effect component. */
function PreferencesLoader() {
  const { user } = useAuth();

  useEffect(() => {
    if (user?.preferences?.theme || user?.preferences?.font) {
      applyTheme(user.preferences.theme || getSavedTheme());
      applyFont(user.preferences.font || getSavedFont());
    } else {
      applyTheme(getSavedTheme());
      applyFont(getSavedFont());
    }
  }, [user]);

  return null;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <Router>
          <AuthProvider>
            <SocketProvider>
            <PreferencesLoader />
            <Routes>
              {/* Public routes (no layout) */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/accept-invite" element={<AcceptInvitePage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              {/* Protected routes (require auth, wrapped in the app shell) */}
              <Route element={<ProtectedLayout />}>
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/projects/:id" element={<ProjectTrackingPage />} />
                <Route path="/teams" element={<TeamsPage />} />
                <Route path="/tech-talk" element={<TechTalkPage />} />
                <Route path="/kudos" element={<KudosPage />} />
                <Route path="/users" element={<UsersPage />} />
                <Route path="/roles" element={<RolesPage />} />
                <Route path="/contacts" element={<ContactsPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/settings" element={<SettingsPage />} />

                {/* Placeholder routes */}
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/deals" element={<UnderConstruction title="Deals" />} />
                <Route path="/companies" element={<UnderConstruction title="Companies" />} />
                <Route path="/products" element={<UnderConstruction title="Products" />} />
                <Route path="/goals" element={<UnderConstruction title="Goals" />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/help" element={<UnderConstruction title="Help" />} />
                <Route path="/your-work" element={<UnderConstruction title="Your Work" />} />
                <Route path="/filters" element={<FiltersPage />} />
                <Route path="/plans" element={<UnderConstruction title="Plans" />} />
                <Route path="/assets" element={<UnderConstruction title="Assets" />} />
                <Route path="/apps" element={<UnderConstruction title="Apps" />} />

                <Route path="/" element={<Navigate to="/projects" replace />} />
                <Route path="*" element={<Navigate to="/projects" replace />} />
              </Route>
            </Routes>
            </SocketProvider>
          </AuthProvider>
        </Router>
        <Toaster />
      </ToastProvider>
    </QueryClientProvider>
  );
}

export default App;
