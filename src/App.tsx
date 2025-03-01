import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import Login from './pages/Login';
import Register from './pages/Register';
import ResetPassword from './pages/ResetPassword';
import AdminDashboard from './pages/admin/Dashboard';
import AdminPapers from './pages/admin/Papers';
import AdminUsers from './pages/admin/Users';
import UserDashboard from './pages/user/Dashboard';
import UserPapers from './pages/user/Papers';
import FacultyReview from './pages/FacultyReview';
import FacultyProfile from './pages/FacultyProfile';
import FacultyList from './pages/FacultyList';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import LandingPage from './pages/LandingPage';
import GpaCalculator from './pages/user/GpaCalculator';
import { useEffect } from 'react';
import { supabase } from './lib/supabase';
import ErrorBoundary from './components/ErrorBoundary';
import Maintenance from './components/Maintenance';

function App() {
  const { session, setSession, setProfile, initializeAuth } = useAuthStore();
  const isMaintenanceMode = false;

  // app.tsx - Auth State Change Listener
  useEffect(() => {
    const setupAuth = async () => {
      await initializeAuth();

      const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
        // console.log('Auth state changed:', event, session);
        setSession(session);

        if (event === 'SIGNED_IN' && session?.user) {
          // Fetch profile after sign-in
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', session.user.id)
            .single();

          if (profileError) {
            console.error('Profile fetch error:', profileError);
          } else {
            setProfile(profile);
            // Redirect based on is_admin
            if (profile?.is_admin) {
              window.location.href = '/admin/dashboard';
            } else {
              window.location.href = '/';
            }
          }
        } else if (event === 'SIGNED_OUT') {
          setSession(null);
          setProfile(null);
        }
      });

      return () => {
        authListener.subscription?.unsubscribe();
      };
    };

    setupAuth();
  }, [setSession, setProfile, initializeAuth]);

  // if (isMaintenanceMode) {
  //   return <Maintenance />;
  // }

  while (true) {
    return <Maintenance />;
  }

  return (
    <ErrorBoundary>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/" element={<LandingPage />} />

          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            {/* Admin Routes */}
            <Route path="/admin" element={<AdminRoute />}>
              <Route path="dashboard" index element={<AdminDashboard />} />
              <Route path="papers" element={<AdminPapers />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="faculty-review" element={<FacultyReview />} />
              <Route path="faculty/:id" element={<FacultyProfile />} />
              <Route path="faculty-list" element={<FacultyList />} />
              <Route path="gpa-calculator" element={<GpaCalculator />} />
            </Route>

            {/* User Routes */}
            <Route path="/dashboard" element={<UserDashboard />} />
            <Route path="/papers" element={<UserPapers />} />
            <Route path="/faculty-review" element={<FacultyReview />} />
            <Route path="/faculty/:id" element={<FacultyProfile />} />
            <Route path="/faculty-list" element={<FacultyList />} />
            <Route path="/gpa-calculator" element={<GpaCalculator />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;