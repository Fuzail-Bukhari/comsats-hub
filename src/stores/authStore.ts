import { create } from 'zustand';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface AuthState {
  session: Session | null;
  profile: any | null;
  user: User | null;
  isAdmin: boolean;
  setSession: (session: Session | null) => void;
  setProfile: (profile: any) => void;
  signOut: () => Promise<void>;
  initializeAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  profile: null,
  user: null,
  isAdmin: false,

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
    console.log('signOut function called');
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Supabase signOut error:', error);
        throw error;
      }
      console.log('Supabase signOut completed');
    } catch (err) {
      console.error('Error during Supabase signOut:', err);
      throw err;
    } finally {
      localStorage.removeItem('session');
      localStorage.removeItem('profile');
      set({ session: null, profile: null, user: null, isAdmin: false });
      console.log('signOut state reset completed');
    }
  },

  initializeAuth: async (): Promise<void> => {
    try {
      console.log('Initializing auth...');
      const storedSession = localStorage.getItem('session');
      let session: Session | null = null;

      if (storedSession) {
        session = JSON.parse(storedSession) as Session;
        set({ session, user: session?.user || null });
      }

      // Fetch the current session from Supabase
      const { data: { session: currentSession }, error } = await supabase.auth.getSession();
      if (error) {
        console.error('Error fetching session:', error);
        set({ session: null, user: null, profile: null, isAdmin: false });
        return;
      }

      if (currentSession) {
        set({ session: currentSession, user: currentSession.user });
        localStorage.setItem('session', JSON.stringify(currentSession));

        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', currentSession.user.id)
          .single();

        if (profileError) {
          console.error('Profile fetch error:', profileError);
          set({ profile: null, isAdmin: false });
        } else {
          set({ profile, isAdmin: profile?.is_admin || false });
          localStorage.setItem('profile', JSON.stringify(profile));
        }
      } else {
        set({ session: null, user: null, profile: null, isAdmin: false });
      }
    } catch (err) {
      console.error('Auth initialization error:', err);
      set({ session: null, user: null, profile: null, isAdmin: false });
    }
  },
}));