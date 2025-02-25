import { create } from 'zustand';
import { Session } from '@supabase/supabase-js';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface AuthState {
  session: Session | null;
  profile: any | null;
  isAdmin: boolean;
  user: User | null;
  setSession: (session: Session | null) => void;
  setProfile: (profile: any) => void;
  signOut: () => Promise<void>;
}

const loadSession = (): Session | null => {
  const sessionStr = localStorage.getItem('session');
  return sessionStr ? JSON.parse(sessionStr) : null;
};

const loadProfile = (): any | null => {
  const profileStr = localStorage.getItem('profile');
  return profileStr ? JSON.parse(profileStr) : null;
};

export const useAuthStore = create<AuthState>((set) => ({
  session: loadSession(),
  profile: loadProfile(),
  isAdmin: loadProfile()?.is_admin || false,
  user: null,
  setSession: (session) => {
    localStorage.setItem('session', JSON.stringify(session));
    set({ session, user: session?.user || null });
  },
  setProfile: (profile) => {
    localStorage.setItem('profile', JSON.stringify(profile));
    set({ profile, isAdmin: profile?.is_admin || false });
  },
  signOut: async () => {
    await supabase.auth.signOut();
    localStorage.removeItem('session');
    localStorage.removeItem('profile');
    set({ session: null, profile: null, isAdmin: false });
  },
}));