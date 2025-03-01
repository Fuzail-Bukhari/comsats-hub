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
  initializeAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  profile: null,
  isAdmin: false,
  user: null,

  initializeAuth: async () => {
    try {
      // console.log('Initializing auth...');
      const { data: { session }, error } = await supabase.auth.getSession();
      if (error) {
        console.error('Error fetching session:', error);
        set({ session: null, profile: null, isAdmin: false });
      } else if (session) {
        set({ session });
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', session.user.id)
          .single();
        if (profileError) {
          console.error('Profile fetch error:', profileError);
        } else {
          set({ profile, isAdmin: profile?.is_admin || false });
        }
      }
    } catch (err) {
      console.error('Auth initialization error:', err);
      set({ session: null, profile: null, isAdmin: false });
    }
  },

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
    // console.log('signOut function called');
    localStorage.removeItem('session');
    localStorage.removeItem('profile');
    set({ session: null, profile: null, isAdmin: false, user: null });
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      // console.log('Supabase signOut completed');
    } catch (err) {
      console.error('Error during Supabase signOut:', err);
      throw err;
    }
  },
}));