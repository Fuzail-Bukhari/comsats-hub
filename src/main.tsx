import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { useAuthStore } from './stores/authStore';

const initializeApp = async () => {
  const authStore = useAuthStore.getState();
  await authStore.initializeAuth(); // Initialize auth before rendering
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>
  );
};

initializeApp();