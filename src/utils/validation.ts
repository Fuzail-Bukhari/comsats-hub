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
  MIN_LENGTH: 8,
  RECOMMENDED_LENGTH: 12,
  UPPERCASE_REGEX: /[A-Z]/,
  LOWERCASE_REGEX: /[a-z]/,
  NUMBER_REGEX: /[0-9]/,
  SPECIAL_CHAR_REGEX: /[^A-Za-z0-9]/,
  MAX_STRENGTH: 5
};

// Password strength checker
export const checkPasswordStrength = (password: string): number => {
  let strength = 0;
  
  // Length checks
  if (password.length >= PASSWORD_REQUIREMENTS.MIN_LENGTH) strength += 1;
  if (password.length >= PASSWORD_REQUIREMENTS.RECOMMENDED_LENGTH) strength += 1;
  
  // Complexity checks
  if (PASSWORD_REQUIREMENTS.UPPERCASE_REGEX.test(password)) strength += 1;
  if (PASSWORD_REQUIREMENTS.LOWERCASE_REGEX.test(password)) strength += 1;
  if (PASSWORD_REQUIREMENTS.NUMBER_REGEX.test(password)) strength += 1;
  if (PASSWORD_REQUIREMENTS.SPECIAL_CHAR_REGEX.test(password)) strength += 1;
  
  return Math.min(strength, PASSWORD_REQUIREMENTS.MAX_STRENGTH);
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
