import { supabase } from './supabase';
import { useAuthStore } from '../stores/authStore';

let lastSessionCheck = 0;
const SESSION_CHECK_INTERVAL = 60000; // Check every minute

export const setupSessionPersistence = () => {
  // Handle storage events (when storage is modified in another tab)
  const handleStorageChange = (e: StorageEvent) => {
    if (e.key === 'session') {
      // console.log('Session changed in another tab');
      
      if (e.newValue) {
        try {
          const newSession = JSON.parse(e.newValue);
          const currentSession = useAuthStore.getState().session;
          
          // Only update if the session is different
          if (!currentSession || currentSession.access_token !== newSession.access_token) {
            // console.log('Updating session from another tab');
            useAuthStore.getState().setSession(newSession);
          }
        } catch (error) {
          console.error('Error parsing session from storage:', error);
        }
      } else {
        // Session was removed in another tab
        // console.log('Session removed in another tab');
        useAuthStore.getState().setSession(null);
      }
    }
  };

  // Handle page visibility changes
  const handleVisibilityChange = async () => {
    if (document.visibilityState === 'visible') {
      const now = Date.now();
      
      // Don't check too frequently
      if (now - lastSessionCheck < SESSION_CHECK_INTERVAL) {
        return;
      }
      
      lastSessionCheck = now;
      
      // console.log('Page became visible, checking session validity');
      
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Error checking session on visibility change:', error);
          return;
        }
        
        const currentSession = useAuthStore.getState().session;
        
        if (session && currentSession) {
          // Check if token is about to expire
          const expiryTime = new Date(session.expires_at! * 1000);
          const now = new Date();
          const timeUntilExpiry = expiryTime.getTime() - now.getTime();
          
          if (timeUntilExpiry < 10 * 60 * 1000) { // 10 minutes
            // console.log('Token expiring soon, refreshing...');
            await supabase.auth.refreshSession();
          }
        } else if (session && !currentSession) {
          // console.log('Found valid session, updating auth store');
          useAuthStore.getState().setSession(session);
        } else if (!session && currentSession) {
          // console.log('No valid session found, clearing auth store');
          useAuthStore.getState().setSession(null);
        }
      } catch (error) {
        console.error('Error during visibility change session check:', error);
      }
    }
  };

  // Handle online/offline events
  const handleOnline = async () => {
    // console.log('Browser came online, checking session');
    
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error('Error checking session when coming online:', error);
        return;
      }
      
      if (session) {
        // console.log('Session is valid after coming online');
        useAuthStore.getState().setSession(session);
      } else {
        // console.log('No valid session after coming online');
        useAuthStore.getState().setSession(null);
      }
    } catch (error) {
      console.error('Error during online session check:', error);
    }
  };

  const handleOffline = () => {
    // console.log('Browser went offline');
    // Don't clear session immediately when offline, just log it
  };

  // Handle window focus/blur
  const handleFocus = () => {
    // console.log('Window focused, triggering session check');
    handleVisibilityChange();
  };

  const handleBlur = () => {
    // console.log('Window blurred');
    // Save current session state
    const currentSession = useAuthStore.getState().session;
    if (currentSession) {
      localStorage.setItem('session', JSON.stringify(currentSession));
    }
  };

  // Add event listeners
  window.addEventListener('storage', handleStorageChange);
  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  window.addEventListener('focus', handleFocus);
  window.addEventListener('blur', handleBlur);

  // Cleanup function
  return () => {
    window.removeEventListener('storage', handleStorageChange);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
    window.removeEventListener('focus', handleFocus);
    window.removeEventListener('blur', handleBlur);
  };
};

// Function to check if the stored session is still valid
export const validateStoredSession = async () => {
  const storedSession = localStorage.getItem('session');
  
  if (!storedSession) {
    return null;
  }
  
  try {
    const parsedSession = JSON.parse(storedSession);
    const expiryTime = new Date(parsedSession.expires_at * 1000);
    const now = new Date();
    
    // Check if token is expired
    if (expiryTime <= now) {
      // console.log('Stored session has expired');
      localStorage.removeItem('session');
      return null;
    }
    
    // Check if token is close to expiry (within 5 minutes)
    const timeUntilExpiry = expiryTime.getTime() - now.getTime();
    
    if (timeUntilExpiry < 5 * 60 * 1000) {
      // console.log('Stored session is close to expiry, attempting refresh');
      
      try {
        const { data: refreshData, error } = await supabase.auth.refreshSession();
        
        if (refreshData?.session) {
          // console.log('Session refreshed successfully');
          localStorage.setItem('session', JSON.stringify(refreshData.session));
          return refreshData.session;
        } else {
          console.error('Failed to refresh session:', error);
          localStorage.removeItem('session');
          return null;
        }
      } catch (error) {
        console.error('Error refreshing session:', error);
        localStorage.removeItem('session');
        return null;
      }
    }
    
    return parsedSession;
  } catch (error) {
    console.error('Error parsing stored session:', error);
    localStorage.removeItem('session');
    return null;
  }
};
