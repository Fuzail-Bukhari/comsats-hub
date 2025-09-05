// Auth configuration constants
export const AUTH_CONFIG = {
  // Production URL (should be your deployed app URL)
  PRODUCTION_URL: 'https://comsatshub.vercel.app',
  
  // Development URL
  DEVELOPMENT_URL: 'http://localhost:5173',
  
  // Get the correct base URL based on environment
  getBaseURL: () => {
    if (import.meta.env.PROD) {
      return AUTH_CONFIG.PRODUCTION_URL;
    }
    return AUTH_CONFIG.DEVELOPMENT_URL;
  },
  
  // Auth redirect URLs
  getRedirectURLs: () => {
    const baseURL = AUTH_CONFIG.getBaseURL();
    return {
      emailVerification: `${baseURL}/auth/callback?type=signup`,
      passwordReset: `${baseURL}/auth/callback?type=recovery`,
      signIn: `${baseURL}/auth/callback`,
    };
  },
  
  // Email template settings
  EMAIL_SETTINGS: {
    // OTP expiry time in seconds (default is 3600 = 1 hour)
    OTP_EXPIRY: 3600,
    
    // Rate limiting
    RATE_LIMIT: {
      PASSWORD_RESET: 60, // 1 minute cooldown
      EMAIL_VERIFICATION: 60, // 1 minute cooldown
    },
  },
};

export default AUTH_CONFIG;
