import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;


export const supabase = createClient(
    supabaseUrl,
    supabaseKey,
    {
        auth: {
            autoRefreshToken: true, // Enable automatic token refresh
            persistSession: true,   // Persist session in local storage
            detectSessionInUrl: true, // Detect session in URL (e.g., for OAuth redirects)
        },
    }
);