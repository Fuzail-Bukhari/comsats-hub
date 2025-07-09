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
import UserInbox from './pages/user/Inbox';
import UserSettings from './pages/user/Settings';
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
import UserProfile from './pages/user/Profile';

import { useEffect, useState } from 'react';
import { supabase } from './lib/supabase';
import ErrorBoundary from './components/ErrorBoundary';
import Maintenance from './components/Maintenance';
// import React from 'react';

function App() {
  const { session, setSession, setProfile, initializeAuth, refreshProfile, refreshSession, handleSessionRefresh } = useAuthStore();
  const [isMaintenanceMode, setIsMaintenanceMode] = useState<boolean | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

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

  // Initialize auth only once when component mounts
  useEffect(() => {
    const setupAuth = async () => {
      try {
        await initializeAuth();

        // Set up custom event listeners for session management
        const handleSessionRefreshed = (event: CustomEvent) => {
          // console.log('Session refreshed event received');
          handleSessionRefresh(event.detail.session);
        };

        const handleSessionInvalid = () => {
          // console.log('Session invalid event received');
          setSession(null);
          setProfile(null);
          window.location.href = '/login';
        };

        window.addEventListener('sessionRefreshed', handleSessionRefreshed as EventListener);
        window.addEventListener('sessionInvalid', handleSessionInvalid);

        // Set up auth state change listener
        const { data: authListener } = supabase.auth.onAuthStateChange(async (event, session) => {
          // console.log('Auth state changed:', event);

          if (event === 'SIGNED_IN' && session?.user) {
            setSession(session);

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
            setProfile(null);
            window.location.href = '/login';
          } else if (event === 'TOKEN_REFRESHED') {
            // console.log('Token refreshed successfully');
            setSession(session);
            if (session?.user) {
              await refreshProfile();
            }
          } else if (event === 'USER_UPDATED') {
            // console.log('User updated');
            setSession(session);
            if (session?.user) {
              await refreshProfile();
            }
          }

          setAuthLoading(false);
        });

        // Import the connection monitoring function
        const { setupConnectionMonitoring } = await import('./lib/supabase');

        // Set up connection monitoring
        const cleanupConnectionMonitoring = setupConnectionMonitoring();

        // Set up periodic session refresh (less frequent than before)
        const refreshInterval = setInterval(async () => {
          if (session && !document.hidden) {
            try {
              await refreshSession();
            } catch (error) {
              console.error('Error during periodic refresh:', error);
            }
          }
        }, 5 * 60 * 1000); // Refresh every 5 minutes instead of 10 seconds

        // Set up a backup channel for connection monitoring
        const channel = supabase.channel('system')
          .on('presence', { event: 'sync' }, () => {
            // console.log('Connection synced via presence channel');
          })
          .on('presence', { event: 'join' }, () => {
            // console.log('Joined presence channel');
          })
          .on('presence', { event: 'leave' }, () => {
            // console.log('Left presence channel - may indicate connection issues');
          })
          .on('broadcast', { event: 'system' }, (payload) => {
            // console.log('System broadcast received:', payload);
          })
          .subscribe((status) => {
            // console.log('Channel status:', status);
          });

        return () => {
          authListener.subscription?.unsubscribe();
          clearInterval(refreshInterval);
          channel.unsubscribe();
          cleanupConnectionMonitoring();
          window.removeEventListener('sessionRefreshed', handleSessionRefreshed as EventListener);
          window.removeEventListener('sessionInvalid', handleSessionInvalid);
        };
      } catch (err) {
        console.error('Error setting up auth:', err);
        setAuthLoading(false);
      }
    };

    setupAuth();
  }, []); // Empty dependency array - only run once on mount

  // Separate effect for maintenance mode check
  useEffect(() => {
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
            <Route path="/inbox" element={<UserInbox />} />
            <Route path="/profile" element={<UserProfile />} />
            <Route path="/settings" element={<UserSettings />} />
            <Route path="/papers" element={<UserPapers />} />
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