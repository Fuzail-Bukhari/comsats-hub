import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

const AdminRoute: React.FC = () => {
  const { profile } = useAuthStore();

  if (!profile?.is_admin) {
    return <Navigate to="/" />;
  }

  return <Outlet />;
};

export default AdminRoute;