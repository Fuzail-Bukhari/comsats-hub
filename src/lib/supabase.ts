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
            }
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
    // Clear any existing timer
    if (connectionTimer) {
        clearInterval(connectionTimer);
    }
    
    // Set up a periodic check
    connectionTimer = window.setInterval(async () => {
        try {
            // Ping the Supabase server to check connection
            const { error } = await supabase.from('profiles').select('id').limit(1);
            
            if (error && error.code === 'PGRST301') {
                // This is an auth error, not a connection error
                console.log('Auth token needs refresh');
                await supabase.auth.refreshSession();
            } else if (error) {
                console.warn('Connection check failed:', error.message);
                // Attempt to reconnect
                await reconnectSupabase();
            }
        } catch (err) {
            console.error('Connection monitoring error:', err);
            // Attempt to reconnect on any error
            await reconnectSupabase();
        }
    }, 30000); // Check every 30 seconds
    
    return () => {
        if (connectionTimer) {
            clearInterval(connectionTimer);
            connectionTimer = null;
        }
    };
};

// Function to handle reconnection with retry logic
let retryCount = 0;
const MAX_RETRIES = 5;

async function reconnectSupabase() {
    try {
        if (retryCount >= MAX_RETRIES) {
            console.error(`Maximum reconnection attempts (${MAX_RETRIES}) reached`);
            retryCount = 0; // Reset for future attempts
            return;
        }
        
        retryCount++;
        console.log(`Attempting to reconnect to Supabase... (Attempt ${retryCount}/${MAX_RETRIES})`);
        
        // Refresh the auth session
        const { data, error } = await supabase.auth.refreshSession();
        
        if (error) {
            console.error('Failed to refresh session during reconnect:', error);
            // If we can't refresh, try to get the current session
            const { data: sessionData } = await supabase.auth.getSession();
            if (sessionData?.session) {
                console.log('Retrieved existing session');
                retryCount = 0; // Reset counter on success
            } else {
                console.warn('No active session found during reconnect');
                // Schedule another retry with exponential backoff if we haven't reached max retries
                if (retryCount < MAX_RETRIES) {
                    const backoffTime = Math.min(1000 * Math.pow(2, retryCount), 30000); // Max 30 seconds
                    console.log(`Scheduling retry in ${backoffTime}ms`);
                    setTimeout(reconnectSupabase, backoffTime);
                }
            }
        } else if (data.session) {
            console.log('Successfully reconnected to Supabase');
            retryCount = 0; // Reset counter on success
        }
    } catch (err) {
        console.error('Reconnection attempt failed:', err);
        // Schedule another retry with exponential backoff if we haven't reached max retries
        if (retryCount < MAX_RETRIES) {
            const backoffTime = Math.min(1000 * Math.pow(2, retryCount), 30000); // Max 30 seconds
            console.log(`Scheduling retry in ${backoffTime}ms`);
            setTimeout(reconnectSupabase, backoffTime);
        }
    }
}