import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(
    supabaseUrl,
    supabaseKey,
    {
        auth: {
            autoRefreshToken: true, // Enable auto refresh to maintain connection
            persistSession: true,    // Persist session in local storage
            detectSessionInUrl: true, // Detect session in URL (e.g., for OAuth redirects)
            storageKey: 'supabase.auth.token', // Custom storage key
            storage: {
                getItem: (key) => localStorage.getItem(key),
                setItem: (key, value) => localStorage.setItem(key, value),
                removeItem: (key) => localStorage.removeItem(key)
            }
        },
        realtime: {
            params: {
                eventsPerSecond: 10
            },
            heartbeat: {
                interval: 10000 // Send heartbeat every 10 seconds
            }
        }
    }
);