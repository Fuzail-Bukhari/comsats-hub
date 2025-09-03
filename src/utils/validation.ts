// Validation utility functions

// Input sanitization
export const sanitizeInput = (input: string): string => {
  return input.trim().replace(/[<>]/g, '');
};

// Email validation
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

// Password validation constants
export const PASSWORD_REQUIREMENTS = {
  MIN_LENGTH: 6, // Supabase minimum
  RECOMMENDED_LENGTH: 8, // Better security
  UPPERCASE_REGEX: /[A-Z]/,
  LOWERCASE_REGEX: /[a-z]/,
  NUMBER_REGEX: /[0-9]/,
  SPECIAL_CHAR_REGEX: /[^A-Za-z0-9]/,
  MAX_STRENGTH: 5
};

// Check if password meets Supabase requirements
export const isValidSupabasePassword = (password: string): { isValid: boolean; message: string } => {
  if (password.length < PASSWORD_REQUIREMENTS.MIN_LENGTH) {
    return { isValid: false, message: 'Password must be at least 6 characters long' };
  }
  
  if (!PASSWORD_REQUIREMENTS.UPPERCASE_REGEX.test(password)) {
    return { isValid: false, message: 'Password must contain at least one uppercase letter' };
  }
  
  if (!PASSWORD_REQUIREMENTS.LOWERCASE_REGEX.test(password)) {
    return { isValid: false, message: 'Password must contain at least one lowercase letter' };
  }
  
  if (!PASSWORD_REQUIREMENTS.NUMBER_REGEX.test(password)) {
    return { isValid: false, message: 'Password must contain at least one number' };
  }
  
  if (!PASSWORD_REQUIREMENTS.SPECIAL_CHAR_REGEX.test(password)) {
    return { isValid: false, message: 'Password must contain at least one special character' };
  }
  
  return { isValid: true, message: 'Password meets all requirements' };
};

// Password strength checker
export const checkPasswordStrength = (password: string): number => {
  let strength = 0;
  
  // Check all required criteria first
  const hasMinLength = password.length >= PASSWORD_REQUIREMENTS.MIN_LENGTH;
  const hasUppercase = PASSWORD_REQUIREMENTS.UPPERCASE_REGEX.test(password);
  const hasLowercase = PASSWORD_REQUIREMENTS.LOWERCASE_REGEX.test(password);
  const hasNumber = PASSWORD_REQUIREMENTS.NUMBER_REGEX.test(password);
  const hasSpecialChar = PASSWORD_REQUIREMENTS.SPECIAL_CHAR_REGEX.test(password);
  
  // Only award points if the requirement is met
  if (hasMinLength) strength += 1;
  if (hasUppercase) strength += 1;
  if (hasLowercase) strength += 1;
  if (hasNumber) strength += 1;
  if (hasSpecialChar) strength += 1;
  
  // Bonus point for recommended length, but only if all basic requirements are met
  if (password.length >= PASSWORD_REQUIREMENTS.RECOMMENDED_LENGTH && 
      hasMinLength && hasUppercase && hasLowercase && hasNumber && hasSpecialChar) {
    strength += 1;
  }
  
  // If any of the core Supabase requirements are missing, cap the strength at 2 (weak)
  if (!hasUppercase || !hasLowercase || !hasNumber || !hasSpecialChar || !hasMinLength) {
    strength = Math.min(strength, 2);
  }
  
  return Math.min(strength, PASSWORD_REQUIREMENTS.MAX_STRENGTH);
};

// Get password strength level for better UI feedback
export const getPasswordStrengthLevel = (password: string): { 
  level: 'very-weak' | 'weak' | 'fair' | 'good' | 'strong';
  score: number;
  color: string;
  text: string;
} => {
  const score = checkPasswordStrength(password);
  
  // Check if password meets all Supabase requirements
  const meetsAllRequirements = isValidSupabasePassword(password).isValid;
  
  if (score === 0 || password.length === 0) {
    return { level: 'very-weak', score, color: 'bg-red-500', text: 'Very Weak' };
  } else if (score === 1 || !meetsAllRequirements) {
    return { level: 'weak', score, color: 'bg-red-500', text: 'Weak' };
  } else if (score === 2 || !meetsAllRequirements) {
    return { level: 'weak', score, color: 'bg-orange-500', text: 'Weak' };
  } else if (score === 3) {
    return { level: 'fair', score, color: 'bg-yellow-500', text: 'Fair' };
  } else if (score === 4) {
    return { level: 'good', score, color: 'bg-blue-500', text: 'Good' };
  } else {
    return { level: 'strong', score, color: 'bg-green-500', text: 'Strong' };
  }
};

// Registration number validation (for student verification)
export const isValidRegistrationNumber = (regNumber: string): boolean => {
  const regNumberRegex = /^[A-Z]{2}\d{2}-[A-Z]{3}-\d{3}$/;
  return regNumberRegex.test(regNumber);
};

// Phone number validation
export const isValidPhoneNumber = (phoneNumber: string): boolean => {
  const phoneRegex = /^\+\d{10,15}$/;
  return phoneRegex.test(phoneNumber);
};

// File type validation
export const isValidImageFile = (file: File): boolean => {
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
  return allowedTypes.includes(file.type);
};

// File size validation (in bytes)
export const isValidFileSize = (file: File, maxSizeInMB: number): boolean => {
  const maxSizeInBytes = maxSizeInMB * 1024 * 1024;
  return file.size <= maxSizeInBytes;
};

// General input validation
export const validateInput = (input: string, type: 'name' | 'email' | 'phone' | 'url' | 'text'): { isValid: boolean; message: string } => {
  const trimmed = input.trim();
  
  if (!trimmed) {
    return { isValid: false, message: 'This field is required' };
  }

  switch (type) {
    case 'name':
      if (trimmed.length < 2) {
        return { isValid: false, message: 'Name must be at least 2 characters' };
      }
      if (trimmed.length > 100) {
        return { isValid: false, message: 'Name must be less than 100 characters' };
      }
      if (!/^[a-zA-Z\s\-']+$/.test(trimmed)) {
        return { isValid: false, message: 'Name can only contain letters, spaces, hyphens, and apostrophes' };
      }
      break;
    
    case 'email':
      if (!isValidEmail(trimmed)) {
        return { isValid: false, message: 'Please enter a valid email address' };
      }
      break;
    
    case 'phone':
      if (!isValidPhoneNumber(trimmed)) {
        return { isValid: false, message: 'Please enter a valid phone number with country code' };
      }
      break;
    
    case 'url':
      try {
        new URL(trimmed);
      } catch {
        return { isValid: false, message: 'Please enter a valid URL' };
      }
      break;
    
    case 'text':
      if (trimmed.length > 1000) {
        return { isValid: false, message: 'Text must be less than 1000 characters' };
      }
      break;
  }

  return { isValid: true, message: '' };
};

// URL validation
export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};
