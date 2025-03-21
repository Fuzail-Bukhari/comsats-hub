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
  refreshProfile: () => Promise<void>;
  refreshSession: () => Promise<void>;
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

  refreshSession: async () => {
    try {
      const { data: { session: currentSession }, error } = await supabase.auth.getSession();
      if (error) throw error;
      if (currentSession) {
        set({ session: currentSession, user: currentSession.user });
        localStorage.setItem('session', JSON.stringify(currentSession));
      }
    } catch (err) {
      console.error('Error refreshing session:', err);
    }
  },

  refreshProfile: async () => {
    try {
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      if (currentSession?.user) {
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', currentSession.user.id)
          .single();

        if (profileError) {
          console.error('Profile refresh error:', profileError);
        } else {
          set({ profile, isAdmin: profile?.is_admin || false });
          localStorage.setItem('profile', JSON.stringify(profile));
        }
      }
    } catch (err) {
      console.error('Error refreshing profile:', err);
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
      // First try to get session from localStorage
      const storedSession = localStorage.getItem('session');
      let session: Session | null = null;

      if (storedSession) {
        session = JSON.parse(storedSession);
        set({ session, user: session?.user || null });
      }

      // Then verify with Supabase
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