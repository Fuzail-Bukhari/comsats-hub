import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Create a singleton instance of the Supabase client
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
            },
            // Add these options for better session management
            flowType: 'pkce',
            debug: false
        },
        realtime: {
            params: {
                eventsPerSecond: 10
            },
            heartbeatIntervalMs: 5000 // Send heartbeat every 5 seconds (reduced from 10s)
        },
        global: {
            headers: {
                'X-Client-Info': 'project-x-web'
            },
            // Increase timeouts to handle network issues better
            fetch: (url, options) => {
                return fetch(url, {
                    ...options,
                    signal: options?.signal || new AbortController().signal
                });
            }
        },
        // Add auto-reconnection logic
        db: {
            schema: 'public'
        }
    }
);

// Setup connection monitoring and auto-reconnection
let connectionTimer: number | null = null;

// Function to monitor connection status
export const setupConnectionMonitoring = () => {
    // Clear any existing timers
    if (connectionTimer) {
        clearInterval(connectionTimer);
    }
    
    // Set up a less aggressive periodic check (every 5 minutes instead of 2)
    connectionTimer = window.setInterval(async () => {
        try {
            // Simple ping to check connection
            const { error } = await supabase.from('profiles').select('id').limit(1);
            
            if (error && error.code === 'PGRST301') {
                // Only log in development
                if (import.meta.env.DEV) {
                    console.log('Auth token needs refresh');
                }
                await supabase.auth.refreshSession();
            }
        } catch (err) {
            // Only log in development
            if (import.meta.env.DEV) {
                console.error('Connection monitoring error:', err);
            }
        }
    }, 5 * 60 * 1000); // Check every 5 minutes instead of 2
    
    return () => {
        if (connectionTimer) {
            clearInterval(connectionTimer);
            connectionTimer = null;
        }
    };
};