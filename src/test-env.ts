// Test environment variables
console.log('Environment Test:', {
  NODE_ENV: process.env.NODE_ENV,
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY ? 'SET' : 'MISSING',
  MODE: import.meta.env.MODE,
  ALL_ENV: import.meta.env
});

export { };
