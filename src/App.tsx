import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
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
import ErrorBoundary from './components/ErrorBoundary';
import Maintenance from './components/Maintenance';

function App() {
  const { session, initializeAuth } = useAuthStore();
  const isMaintenanceMode = true; // Set this flag to true to enable maintenance mode

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  if (isMaintenanceMode) {
    return <Maintenance />;
  }

  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ErrorBoundary>
        <Routes>
          <Route path="/login" element={!session ? <Login /> : <Navigate to="/" />} />
          <Route path="/register" element={!session ? <Register /> : <Navigate to="/" />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/" element={<LandingPage />} />

          <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
            {/* Admin Routes */}
            <Route path="/admin" element={<AdminRoute />}>
              <Route path='dashboard' index element={<AdminDashboard />} />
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
      </ErrorBoundary>
    </BrowserRouter>
  );
}

export default App;