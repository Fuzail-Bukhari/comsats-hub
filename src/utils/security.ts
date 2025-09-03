// Security middleware and utilities

import { supabase } from '../lib/supabase';
import { logger } from './logger';

// Rate limiting storage (in production, use Redis or similar)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

// Rate limiting function
export const checkRateLimit = (key: string, maxAttempts: number, windowMs: number): boolean => {
  const now = Date.now();
  const record = rateLimitStore.get(key);

  if (!record || now > record.resetTime) {
    rateLimitStore.set(key, { count: 1, resetTime: now + windowMs });
    return true;
  }

  if (record.count >= maxAttempts) {
    logger.warn(`Rate limit exceeded for key: ${key}`);
    return false;
  }

  record.count++;
  return true;
};

// Clean up expired rate limit records
export const cleanupRateLimit = () => {
  const now = Date.now();
  for (const [key, record] of rateLimitStore.entries()) {
    if (now > record.resetTime) {
      rateLimitStore.delete(key);
    }
  }
};

// Set up periodic cleanup
setInterval(cleanupRateLimit, 5 * 60 * 1000); // Clean up every 5 minutes

// Session security helpers
export const isValidSession = (session: any): boolean => {
  if (!session || !session.access_token || !session.expires_at) {
    return false;
  }
  
  const expiryTime = new Date(session.expires_at * 1000);
  const now = new Date();
  
  return expiryTime > now;
};

// Admin authorization check
export const checkAdminAuth = async (userId: string): Promise<boolean> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('is_admin')
      .eq('id', userId)
      .single();

    if (error) {
      logger.error('Admin auth check failed', error);
      return false;
    }

    return data?.is_admin === true;
  } catch (err) {
    logger.error('Admin auth check error', err);
    return false;
  }
};

// File upload security
export const validateFileUpload = (file: File, allowedTypes: string[], maxSizeMB: number): string | null => {
  // Check file type
  if (!allowedTypes.includes(file.type)) {
    return `Invalid file type. Allowed types: ${allowedTypes.join(', ')}`;
  }

  // Check file size
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return `File size exceeds ${maxSizeMB}MB limit`;
  }

  // Check file name for malicious content
  const filename = file.name.toLowerCase();
  if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
    return 'Invalid file name';
  }

  return null; // Valid file
};

// Content Security Policy headers (for server-side implementation)
export const CSP_HEADERS = {
  'Content-Security-Policy': [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "connect-src 'self' https://*.supabase.co wss://*.supabase.co",
    "font-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "form-action 'self'"
  ].join('; ')
};

// CSRF token helpers (for form submissions)
export const generateCSRFToken = (): string => {
  return crypto.randomUUID();
};

export const validateCSRFToken = (token: string, storedToken: string): boolean => {
  return token === storedToken;
};
