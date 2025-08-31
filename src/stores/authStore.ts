import { create } from 'zustand';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { logger } from '../utils/logger';

interface AuthState {
  session: Session | null;
  profile: any | null;
  user: User | null;
  isAdmin: boolean;
  isRefreshing: boolean;
  setSession: (session: Session | null) => void;
  setProfile: (profile: any) => void;
  signOut: () => Promise<void>;
  initializeAuth: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  refreshSession: () => Promise<void>;
  handleSessionRefresh: (session: Session) => Promise<void>;
}

// Helper function to fetch and set user profile
async function fetchAndSetProfile(userId: string) {
  try {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (profileError) {
      logger.error('Profile fetch error', profileError);
      // Try to use cached profile
      const storedProfile = localStorage.getItem('profile');
      if (storedProfile) {
        try {
          const parsedProfile = JSON.parse(storedProfile);
          if (parsedProfile.id === userId) {
            useAuthStore.setState({ 
              profile: parsedProfile, 
              isAdmin: parsedProfile?.is_admin || false 
            });
            return parsedProfile;
          }
        } catch (e) {
          logger.error('Error parsing stored profile', e);
        }
      }
      useAuthStore.setState({ profile: null, isAdmin: false });
      return null;
    } else {
      localStorage.setItem('profile', JSON.stringify(profile));
      useAuthStore.setState({ 
        profile, 
        isAdmin: profile?.is_admin || false 
      });
      return profile;
    }
  } catch (err) {
    logger.error('Error in fetchAndSetProfile', err);
    return null;
  }
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  profile: null,
  user: null,
  isAdmin: false,
  isRefreshing: false,

  setSession: (session) => {
    if (session) {
      localStorage.setItem('session', JSON.stringify(session));
    } else {
      localStorage.removeItem('session');
    }
    set({ session, user: session?.user || null });
  },

  setProfile: (profile) => {
    if (profile) {
      localStorage.setItem('profile', JSON.stringify(profile));
    } else {
      localStorage.removeItem('profile');
    }
    set({ profile, isAdmin: profile?.is_admin || false });
  },

  handleSessionRefresh: async (session: Session) => {
    try {
      set({ isRefreshing: true });
      
      // Update session
      localStorage.setItem('session', JSON.stringify(session));
      set({ session, user: session.user });
      
      // Refresh profile if we have a user
      if (session.user) {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
          
        if (!error && profile) {
          localStorage.setItem('profile', JSON.stringify(profile));
          set({ profile, isAdmin: profile?.is_admin || false });
        }
      }
      
      // console.log('Session refreshed successfully in auth store');
    } catch (error) {
      console.error('Error handling session refresh:', error);
    } finally {
      set({ isRefreshing: false });
    }
  },

  refreshSession: async () => {
    try {
      set({ isRefreshing: true });
      
      // First try to refresh the token
      const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession();
      
      if (refreshData?.session) {
        localStorage.setItem('session', JSON.stringify(refreshData.session));
        set({ session: refreshData.session, user: refreshData.session.user });
        
        // Also refresh the profile
        if (refreshData.session.user) {
          const { data: profile, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', refreshData.session.user.id)
            .single();
            
          if (!profileError && profile) {
            localStorage.setItem('profile', JSON.stringify(profile));
            set({ profile, isAdmin: profile?.is_admin || false });
          }
        }
        
        // console.log('Session and profile refreshed successfully');
        return;
      }
      
      if (refreshError) {
        console.warn('Session refresh failed, falling back to getSession:', refreshError.message);
        
        // If refresh fails, try to get the current session as fallback
        const { data: { session: currentSession }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Failed to get current session:', error);
          // Check if we have a valid stored session
          const storedSession = localStorage.getItem('session');
          if (storedSession) {
            try {
              const parsedSession = JSON.parse(storedSession);
              const expiryTime = new Date(parsedSession.expires_at * 1000);
              if (expiryTime > new Date()) {
                // console.log('Using valid stored session as fallback');
                set({ session: parsedSession, user: parsedSession.user });
                return;
              } else {
                console.warn('Stored session has expired');
                localStorage.removeItem('session');
                localStorage.removeItem('profile');
                set({ session: null, user: null, profile: null, isAdmin: false });
              }
            } catch (parseError) {
              console.error('Error parsing stored session:', parseError);
              localStorage.removeItem('session');
            }
          }
          return;
        }
        
        if (currentSession) {
          localStorage.setItem('session', JSON.stringify(currentSession));
          set({ session: currentSession, user: currentSession.user });
        } else {
          // No active session found, clear everything
          localStorage.removeItem('session');
          localStorage.removeItem('profile');
          set({ session: null, user: null, profile: null, isAdmin: false });
        }
      }
    } catch (err) {
      console.error('Error refreshing session:', err);
      // Don't clear the session on error - let the app try to recover
    } finally {
      set({ isRefreshing: false });
    }
  },

  refreshProfile: async () => {
    try {
      // Get the current session
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      
      // If we have a session with a user, fetch their profile
      if (currentSession?.user) {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', currentSession.user.id)
          .single();

        if (profileError) {
          console.error('Profile refresh error:', profileError);
          
          // Try to use cached profile if available
          const storedProfile = localStorage.getItem('profile');
          if (storedProfile) {
            try {
              const parsedProfile = JSON.parse(storedProfile);
              if (parsedProfile.id === currentSession.user.id) {
                // console.log('Using cached profile as fallback');
                set({ profile: parsedProfile, isAdmin: parsedProfile?.is_admin || false });
              }
            } catch (parseError) {
              console.error('Error parsing stored profile:', parseError);
            }
          }
        } else {
          set({ profile, isAdmin: profile?.is_admin || false });
          localStorage.setItem('profile', JSON.stringify(profile));
        }
      } else {
        // If we don't have a session but have a stored profile, check if we should keep it
        const storedSession = localStorage.getItem('session');
        const storedProfile = localStorage.getItem('profile');
        
        if (!storedSession && storedProfile) {
          // If we have a profile but no session, clear the profile
          localStorage.removeItem('profile');
          set({ profile: null, isAdmin: false });
        }
      }
    } catch (err) {
      console.error('Error refreshing profile:', err);
      // Don't clear the profile on error - let the app try to recover
    }
  },

  signOut: async () => {
    localStorage.removeItem('session');
    localStorage.removeItem('profile');
    set({ session: null, profile: null, isAdmin: false, user: null });
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (err) {
      console.error('Error during Supabase signOut:', err);
      throw err;
    }
  },

  initializeAuth: async (): Promise<void> => {
    try {
      // First try to get session from localStorage for immediate UI update
      const storedSession = localStorage.getItem('session');
      let session: Session | null = null;

      if (storedSession) {
        try {
          session = JSON.parse(storedSession);
          // Check if the stored session is expired
          const expiryTime = new Date((session?.expires_at || 0) * 1000);
          if (expiryTime > new Date()) {
            // Session is still valid, use it temporarily while we verify with server
            set({ session, user: session?.user || null });
          } else {
            // console.log('Stored session has expired, will fetch new one');
            localStorage.removeItem('session');
            session = null;
          }
        } catch (parseError) {
          console.error('Error parsing stored session:', parseError);
          localStorage.removeItem('session');
          session = null;
        }
      }

      // Try to refresh the session first for better reliability
      const { data: refreshData } = await supabase.auth.refreshSession();
      
      if (refreshData?.session) {
        // Successfully refreshed the session
        set({ session: refreshData.session, user: refreshData.session.user });
        localStorage.setItem('session', JSON.stringify(refreshData.session));
        
        // Fetch the user profile
        await fetchAndSetProfile(refreshData.session.user.id);
        return;
      }
      
      // If refresh failed, get the current session
      const { data: { session: currentSession }, error } = await supabase.auth.getSession();
      
      if (error) {
        console.error('Error fetching session:', error);
        // Only clear if we don't have a valid stored session
        if (!session) {
          set({ session: null, user: null, profile: null, isAdmin: false });
        }
        return;
      }

      if (currentSession) {
        set({ session: currentSession, user: currentSession.user });
        localStorage.setItem('session', JSON.stringify(currentSession));
        
        // Fetch the user profile
        await fetchAndSetProfile(currentSession.user.id);
      } else {
        // No active session found
        localStorage.removeItem('session');
        localStorage.removeItem('profile');
        set({ session: null, user: null, profile: null, isAdmin: false });
      }
    } catch (err) {
      console.error('Auth initialization error:', err);
      // Don't clear everything on error if we have a stored session
      const storedSession = localStorage.getItem('session');
      if (!storedSession) {
        set({ session: null, user: null, profile: null, isAdmin: false });
      }
    }
  },
}));