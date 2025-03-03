import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import Login from './pages/Login';
import Register from './pages/Register';
import ResetPassword from './pages/ResetPassword';
import AdminDashboard from './pages/admin/Dashboard';
import AdminPapers from './pages/admin/Papers';
import AdminUsers from './pages/admin/Users';
import UserDashboard from './pages/user/Dashboard';
import FacultyReview from './pages/FacultyReview';
import FacultyProfile from './pages/FacultyProfile';
import FacultyList from './pages/FacultyList';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import AdminRoute from './components/AdminRoute';
import LandingPage from './pages/LandingPage';
import GpaCalculator from './pages/user/GpaCalculator';
import ProfileVerification from './pages/ProfileVerification';
import ProgrammingNotes from './pages/ProgrammingNotes';

import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import ErrorBoundary from './components/ErrorBoundary';
import Maintenance from './components/Maintenance';
import React from 'react';

function App() {
  const { session, setSession, setProfile, initializeAuth } = useAuthStore();
  const [isMaintenanceMode, setIsMaintenanceMode] = useState<boolean | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const { user } = session || {};

  const checkMaintenanceMode = async () => {
    try {
      const { data, error } = await supabase
        .from('website_config')
        .select('config_value')
        .eq('config_key', 'is_maintenance_mode')
        .maybeSingle();

      if (error) {
        console.error('Error fetching maintenance mode:', error);
        return { enabled: false, message: '' };
      }

      return data?.config_value || { enabled: false, message: '' };
    } catch (err) {
      console.error('Unexpected error fetching maintenance mode:', err);
      return { enabled: false, message: '' };
    }
  };

  useEffect(() => {
    const setupAuth = async () => {
      try {
        await initializeAuth();

        const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
          console.log('Auth state changed:', event, session);
          setSession(session);

          if (event === 'SIGNED_IN' && session?.user) {
            const { data: profile, error: profileError } = await supabase
              .from('profiles')
              .select('*')
              .eq('id', session.user.id)
              .single();

            if (profileError) {
              console.error('Profile fetch error:', profileError);
            } else {
              setProfile(profile);
              if (profile?.is_admin) {
                window.location.href = '/admin/dashboard';
              } else {
                window.location.href = '/dashboard';
              }
            }
          } else if (event === 'SIGNED_OUT') {
            
            setSession(null);
            // setProfile(null);
            window.location.href = '/login';
          } else if (event === 'TOKEN_REFRESHED') {
            console.log('Token refreshed successfully:', session);
            setSession(session);
          }

          setAuthLoading(false);
        });

        // Monitor session expiration and proactively refresh
        const interval = setInterval(async () => {
          if (session && session.expires_at) {
            const currentTime = Math.floor(Date.now() / 1000);
            const timeUntilExpiry = session.expires_at - currentTime;

            // Refresh token if it will expire in the next 30 seconds
            if (timeUntilExpiry < 60) {
              console.log('Token nearing expiry, refreshing...');
              const { data: { session: refreshedSession }, error } = await supabase.auth.refreshSession();
              if (error) {
                console.error('Error refreshing token:', error);
                window.location.href = '/login'; // Force re-login on failure
              } else if (refreshedSession) {
                setSession(refreshedSession);
              }
            }
          }
        }, 10000); // Check every 10 seconds

        return () => {
          authListener.subscription?.unsubscribe();
          clearInterval(interval);
        };
      } catch (err) {
        console.error('Error setting up auth:', err);
        setAuthLoading(false);
      }
    };

    setupAuth();
  }, [setSession, setProfile, initializeAuth]);

  React.useEffect(() => {
    const fetchMaintenanceMode = async () => {
      if (session !== undefined) {
        const result = await checkMaintenanceMode();
        setIsMaintenanceMode(result.enabled);
      }
    };

    fetchMaintenanceMode();
  }, [session]);

  // if (isMaintenanceMode) {
  //   return <Maintenance />;
  // }

  // while(true){
  //   return <Maintenance />;
  // }

  if (authLoading || isMaintenanceMode === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <svg
            className="animate-spin h-12 w-12 text-accentColor mx-auto mb-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
          <p className="text-gray-600 text-lg">Loading...</p>
        </div>
      </div>
    );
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
            <Route path="/admin" element={<AdminRoute />}>
              <Route path="dashboard" index element={<AdminDashboard />} />
              <Route path="papers" element={<AdminPapers />} />
              <Route path="users" element={<AdminUsers />} />
              <Route path="faculty-review" element={<FacultyReview />} />
              <Route path="faculty/:id" element={<FacultyProfile />} />
              <Route path="faculty-list" element={<FacultyList />} />
              <Route path="gpa-calculator" element={<GpaCalculator />} />
            </Route>

            <Route path="/dashboard" element={<UserDashboard />} />
            <Route path="/faculty-review" element={<FacultyReview />} />
            <Route path="/faculty/:id" element={<FacultyProfile />} />
            <Route path="/faculty-list" element={<FacultyList />} />
            <Route path="/gpa-calculator" element={<GpaCalculator />} />
            <Route path="/programming-notes" element={<ProgrammingNotes />} />
            <Route path="/:id/verification" element={<ProfileVerification />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  );
}

export default App;