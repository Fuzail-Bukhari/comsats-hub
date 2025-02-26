import { create } from 'zustand';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface AuthState {
  session: Session | null;
  profile: any | null;
  isAdmin: boolean;
  user: User | null;
  setSession: (session: Session | null) => void;
  setProfile: (profile: any) => void;
  signOut: () => Promise<void>;
  initializeAuth: () => Promise<void>; // New method to initialize auth
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  profile: null,
  isAdmin: false,
  user: null,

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

  signOut: async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('session');
    localStorage.removeItem('profile');
    set({ session: null, profile: null, isAdmin: false, user: null });
  },

  initializeAuth: async (): Promise<void> => {
    try {
      console.log('Initializing auth...');
      // Check localStorage for session
      const storedSession = localStorage.getItem('session');
      if (storedSession) {
        const session = JSON.parse(storedSession) as Session;
        set({ session, user: session.user || null });
        // console.log('Loaded session from localStorage:', session);
      } else {
        // Fetch current session from Supabase
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) {
          console.error('Error fetching session:', error);
          set({ session: null, user: null });
        } else {
          set({ session, user: session?.user || null });
          if (session) {
            localStorage.setItem('session', JSON.stringify(session));
            console.log('Fetched session from Supabase:', session);
          }
        }
      }

      // Subscribe to auth state changes
      const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
        console.log('Auth state changed:', event, session);
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED') {
          set({ session, user: session?.user || null });
          if (session) {
            localStorage.setItem('session', JSON.stringify(session));
          } else {
            localStorage.removeItem('session');
          }
        }
      });

      // Cleanup subscription on unmount (optional, handled by Zustand lifecycle)
      authListener.subscription.unsubscribe();
    } catch (err) {
      console.error('Auth initialization error:', err);
      set({ session: null, user: null });
    }
  },
}));