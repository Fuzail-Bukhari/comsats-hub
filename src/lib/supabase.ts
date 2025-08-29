import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Debug: Check if environment variables are loaded
if (!supabaseUrl || !supabaseKey) {
    console.error('Supabase environment variables missing:', {
        url: !!supabaseUrl,
        key: !!supabaseKey,
        actualUrl: supabaseUrl,
        env: import.meta.env
    });
    
    // Show user-friendly error
    const errorMessage = 'Application configuration error. Please contact support.';
    
    if (typeof window !== 'undefined') {
        alert(errorMessage);
    }
    
    throw new Error('Missing Supabase environment variables');
}

// Debug function to check Supabase configuration
export const debugSupabaseConfig = () => {
    console.log('Supabase Configuration Debug:', {
        url: supabaseUrl,
        keyPresent: !!supabaseKey,
        keyLength: supabaseKey?.length,
        envMode: import.meta.env.MODE,
        allEnvVars: import.meta.env
    });
};

// Create a singleton instance of the Supabase client
export const supabase = createClient(
    supabaseUrl,
    supabaseKey,
    {
        auth: {
            autoRefreshToken: true,
            persistSession: true,
            detectSessionInUrl: true,
            storageKey: 'supabase.auth.token',
            storage: {
                getItem: (key) => localStorage.getItem(key),
                setItem: (key, value) => localStorage.setItem(key, value),
                removeItem: (key) => localStorage.removeItem(key)
            },
            flowType: 'pkce',
            debug: false
        },
        realtime: {
            params: {
                eventsPerSecond: 10
            },
            // Adaptive heartbeat based on tab visibility
            heartbeatIntervalMs: 30000, // Start with 30 seconds
            reconnectAfterMs: function (tries: number) {
                // More aggressive reconnection when page is active
                const baseDelay = document.hidden ? 5000 : 1000;
                return Math.min(tries * baseDelay, document.hidden ? 30000 : 10000);
            },
            // Add timeout for better connection handling
            timeout: 10000
        },
        global: {
            headers: {
                'X-Client-Info': 'project-x-web',
                'X-Client-Version': '1.0.0'
            },
            fetch: (url, options) => {
                // Add timeout to all requests
                const controller = new AbortController();
                const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout
                
                return fetch(url, {
                    ...options,
                    signal: controller.signal
                }).finally(() => {
                    clearTimeout(timeoutId);
                });
            }
        },
        db: {
            schema: 'public'
        }
    }
);

// Setup connection monitoring and auto-reconnection
let connectionTimer: number | null = null;
let isPageVisible = !document.hidden;

// Listen for page visibility changes
document.addEventListener('visibilitychange', () => {
    isPageVisible = !document.hidden;
    
    if (isPageVisible) {
        // console.log('Page visible - adjusting connection monitoring');
        // Immediately check connection when page becomes visible
        checkConnectionHealth();
    } else {
        // console.log('Page hidden - reducing connection monitoring frequency');
    }
});

// Enhanced connection health check
const checkConnectionHealth = async () => {
    try {
        const startTime = Date.now();
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        
        if (sessionError) {
            console.error('Session check failed:', sessionError);
            await supabase.auth.refreshSession();
            return;
        }
        
        if (!session) {
            // console.log('No active session');
            return;
        }
        
        // Check if session is about to expire (within 5 minutes)
        const expiresAt = session.expires_at;
        const now = Math.floor(Date.now() / 1000);
        const timeUntilExpiry = (expiresAt || 0) - now;
        
        if (timeUntilExpiry < 300) { // Less than 5 minutes
            // console.log('Session expiring soon, refreshing...');
            await supabase.auth.refreshSession();
        }
        
        // Test database connectivity
        const { error: dbError } = await supabase.from('profiles').select('id').limit(1);
        
        if (dbError) {
            console.error('Database connectivity test failed:', dbError);
            
            if (dbError.code === 'PGRST301' || dbError.message?.includes('JWT')) {
                // console.log('Auth error detected, refreshing session...');
                await supabase.auth.refreshSession();
            }
        } else {
            const responseTime = Date.now() - startTime;
            if (responseTime > 5000) {
                console.warn(`Slow database response: ${responseTime}ms`);
            }
        }
    } catch (err) {
        console.error('Connection health check failed:', err);
    }
};

// Function to monitor connection status
export const setupConnectionMonitoring = () => {
    // Clear any existing timers
    if (connectionTimer) {
        clearInterval(connectionTimer);
    }
    
    // Dynamic interval based on page visibility
    const getCheckInterval = () => {
        return isPageVisible ? 2 * 60 * 1000 : 5 * 60 * 1000; // 2 min active, 5 min background
    };
    
    const setupTimer = () => {
        const interval = getCheckInterval();
        connectionTimer = window.setInterval(checkConnectionHealth, interval);
    };
    
    setupTimer();
    
    // Adjust timer when visibility changes
    const handleVisibilityChange = () => {
        if (connectionTimer) {
            clearInterval(connectionTimer);
        }
        setupTimer();
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    // Initial connection check
    checkConnectionHealth();
    
    return () => {
        if (connectionTimer) {
            clearInterval(connectionTimer);
            connectionTimer = null;
        }
        document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
};

// Add a function to manually trigger connection check
export const checkConnection = checkConnectionHealth;