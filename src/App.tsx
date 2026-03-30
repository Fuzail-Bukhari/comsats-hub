import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { Analytics } from '@vercel/analytics/react';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ResetPassword from './pages/auth/ResetPassword';
import OAuthCallback from './components/OAuthCallback';
import EmailVerification from './components/EmailVerification';
import AdminDashboard from './pages/admin/Dashboard';
import AdminPapers from './pages/admin/Papers';
import AdminUsers from './pages/admin/Users';
import AdminFaculties from './pages/admin/Faculties';
import UserDashboard from './pages/user/Dashboard';
import UserSettings from './pages/user/Settings';
import TeamManagementDisabled from './pages/user/TeamManagementDisabled';
import FacultyReview from './pages/faculty/FacultyReview';
import FacultyProfile from './pages/faculty/FacultyProfile';
import FacultyList from './pages/faculty/FacultyList';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import VerifiedRoute from './components/VerifiedRoute';
import LandingPage from './pages/LandingPage';
import GpaCalculator from './pages/user/GpaCalculator';
import ProfileVerification from './pages/ProfileVerification';
import ProgrammingNotes from './pages/ProgrammingNotes';
import UserProfile from './pages/user/Profile';
import UserFeedback from './pages/user/Feedback';
import UserNotifications from './pages/user/Notifications';
import TimetableBuilder from './pages/user/TimetableBuilder';
import SharedTimetable from './pages/user/SharedTimetable';
import AdminNotifications from './pages/admin/Notifications';
import AdminFeedback from './pages/admin/Feedback';
import AdminSettings from './pages/admin/Settings';
import ErrorBoundary from './components/ErrorBoundary';
import MaintenanceWrapper from './components/MaintenanceWrapper';
import { AuthProvider } from './components/AuthContext';
import { useEffect } from 'react';
import { initializeTheme } from './utils/theme';

function App() {
  useEffect(() => {
    initializeTheme();
  }, []);

  return (
    <ErrorBoundary>
      <AuthProvider>
        <MaintenanceWrapper>
          <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/auth/callback" element={<OAuthCallback />} />
              <Route path="/verify-email" element={<EmailVerification />} />
              <Route path="/" element={<LandingPage />} />

              <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
                <Route path="/admin" element={<AdminRoute />}>
                  <Route path="dashboard" index element={<AdminDashboard />} />
                  <Route path="settings" element={<AdminSettings />} />
                  <Route path="notifications" element={<AdminNotifications />} />
                  <Route path="feedback" element={<AdminFeedback />} />
                  <Route path="papers" element={<AdminPapers />} />
                  <Route path="users" element={<AdminUsers />} />
                  <Route path="faculties" element={<AdminFaculties />} />
                  <Route path="faculty-review" element={<FacultyReview />} />
                  <Route path="faculty/:id" element={<FacultyProfile />} />
                  <Route path="faculty-list" element={<FacultyList />} />
                  <Route path="gpa-calculator" element={<GpaCalculator />} />
                </Route>

                <Route path="/dashboard" element={<UserDashboard />} />
                <Route path="/profile" element={<UserProfile />} />
                <Route path="/feedback" element={<UserFeedback />} />
                <Route path="/notifications" element={<UserNotifications />} />
                <Route path="/settings" element={<UserSettings />} />
                <Route path="/team-management" element={<VerifiedRoute><TeamManagementDisabled /></VerifiedRoute>} />
                <Route path="/faculty-review" element={<FacultyReview />} />
                <Route path="/faculty/:id" element={<FacultyProfile />} />
                <Route path="/faculty-list" element={<FacultyList />} />
                <Route path="/gpa-calculator" element={<GpaCalculator />} />
                <Route path="/timetable-builder" element={<TimetableBuilder />} />
                <Route path="/shared-timetable/:sharedId" element={<SharedTimetable />} />
                <Route path="/timetable-builder/shared/:sharedId" element={<SharedTimetable />} />
                <Route path="/programming-notes" element={<ProgrammingNotes />} />
                <Route path="/profile/verification/:id" element={<ProfileVerification />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </MaintenanceWrapper>
      </AuthProvider>

      {/* Toast Notifications */}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: 'var(--bg-secondary)',
            color: 'var(--text-primary)',
            borderRadius: '12px',
            border: '1px solid var(--bg-tertiary)',
            boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
            fontSize: '14px',
            fontWeight: '500',
          },
          success: {
            iconTheme: {
              primary: '#10B981',
              secondary: '#fff',
            },
            style: {
              border: '1px solid #10B981',
            },
          },
          error: {
            iconTheme: {
              primary: '#EF4444',
              secondary: '#fff',
            },
            style: {
              border: '1px solid #EF4444',
            },
          },
        }}
      />

      {/* Vercel Speed Insights */}
      <SpeedInsights />

      {/* Vercel Analytics */}
      <Analytics />
    </ErrorBoundary>
  );
}

export default App;
