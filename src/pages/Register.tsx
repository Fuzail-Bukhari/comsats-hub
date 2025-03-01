import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import { Eye, EyeOff, UserPlus } from 'lucide-react';
import { FcGoogle } from 'react-icons/fc';

const Register: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const [showPassword, setShowPassword] = useState(false); // Show password toggle
  const [passwordStrength, setPasswordStrength] = useState(''); // Password strength indicator
  const navigate = useNavigate();
  const { session } = useAuthStore();

  const checkPasswordStrength = (password: string) => {
    const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    const mediumRegex = /^(?=.*[a-zA-Z])(?=.*\d)[A-Za-z\d]{8,}$/;

    if (strongRegex.test(password)) {
      setPasswordStrength('strong');
    } else if (mediumRegex.test(password)) {
      setPasswordStrength('medium');
    } else {
      setPasswordStrength('weak');
    }
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPassword(e.target.value);
    checkPasswordStrength(e.target.value);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Register the user and send a verification email
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      if (signUpError) throw signUpError;
      if (!authData.user) throw new Error('Registration failed');

      // Show a message to the user to verify their email
      setVerificationSent(true);
    } catch (err: any) {
      console.error('Registration error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

    const handleGoogleSignup = async () => {
    setError('');
    setLoading(true);
  
    try {
      // Sign up with Google OAuth
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin, // Redirect to the current origin after login
        },
      });
  
      if (error) throw error;
  
      // The user will be redirected to Google for authentication.
      // After authentication, Supabase will redirect back to your app, and App.tsx will handle the session and profile creation.
    } catch (err: any) {
      console.error('Google signup error:', err);
      setError(err.message || 'Failed to sign up with Google');
    } finally {
      setLoading(false);
    }
  };

  // Redirect to home if already signed in (handled by App.tsx)
  if (session && !verificationSent) {
    navigate('/');
    return null;
  }

  return (
    <div className="min-h-screen bg-primaryBg flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md z-20">
        <div className="flex justify-center">
          <UserPlus className="h-12 w-12 text-accentColor" />
        </div>
        <h2 className="mt-6 text-center text-2xl sm:text-3xl font-bold text-textPrimary">
          Create a new account
        </h2>
        <p className="mt-2 text-center text-sm text-textSecondary">
          Or{' '}
          <Link
            to="/login"
            className="font-medium text-accentColor hover:text-accentColorHover transition-colors"
          >
            sign in to your account
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-20">
        <div className="bg-secondaryBg py-8 px-4 shadow-xl sm:rounded-2xl sm:px-10">
          {verificationSent ? (
            <div className="space-y-6">
              <div className="bg-successBg border border-successBg text-successText px-4 py-3 rounded-lg text-sm">
                A verification email has been sent to <span className="font-medium">{email}</span>.
              </div>
              <p className="text-center text-sm text-textSecondary">
                Please verify your email to complete the registration.
              </p>
            </div>
          ) : (
            <>
              <form className="space-y-6" onSubmit={handleRegister}>
                {error && (
                  <div className="bg-errorBg border border-errorBg text-errorText px-4 py-3 rounded-lg text-sm">
                    {error}
                  </div>
                )}

                <div>
                  <label htmlFor="fullName" className="block text-sm font-medium text-textSecondary mb-2">
                    Full name
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border border-quaternaryBg bg-primaryBg text-textPrimary placeholder-textSecondary focus:outline-none focus:ring-2 focus:ring-accentColor transition-all"
                    placeholder="John Doe"
                  />
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-textSecondary mb-2">
                    Email address
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 rounded-lg border border-quaternaryBg bg-primaryBg text-textPrimary placeholder-textSecondary focus:outline-none focus:ring-2 focus:ring-accentColor transition-all"
                    placeholder="your@email.com"
                  />
                </div>

                <div>
                  <label htmlFor="password" className="block text-sm font-medium text-textSecondary mb-2">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={handlePasswordChange}
                      className="w-full px-4 py-3 rounded-lg border border-quaternaryBg bg-primaryBg text-textPrimary placeholder-textSecondary focus:outline-none focus:ring-2 focus:ring-accentColor transition-all"
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-textSecondary hover:text-textPrimary transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                  {password && (
                    <div className="mt-2 text-sm text-textSecondary">
                      Password strength:{" "}
                      <span
                        className={`font-medium ${
                          passwordStrength === 'strong'
                            ? 'text-successText'
                            : passwordStrength === 'medium'
                            ? 'text-warningText'
                            : 'text-errorText'
                        }`}
                      >
                        {passwordStrength}
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading || passwordStrength === 'weak'}
                  className="w-full py-3 px-4 rounded-lg font-medium bg-accentColor text-textTertiary hover:bg-accentColorHover focus:ring-2 focus:ring-offset-2 focus:ring-accentColor disabled:opacity-50 transition-colors"
                >
                  {loading ? 'Creating account...' : 'Create account'}
                </button>
              </form>

              {/* Divider */}
              <div className="relative my-8">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-quaternaryBg"></div>
                </div>
                <div className="relative flex justify-center">
                  <span className="px-2 bg-secondaryBg text-sm text-textSecondary">Or continue with</span>
                </div>
              </div>

              {/* Google Sign-Up */}
              <button
                onClick={handleGoogleSignup}
                disabled={loading}
                className="w-full py-3 px-4 rounded-lg font-medium bg-primaryBg text-textPrimary border border-quaternaryBg hover:border-accentColor focus:ring-2 focus:ring-accentColor disabled:opacity-50 transition-all flex items-center justify-center gap-3"
              >
                <FcGoogle className="h-5 w-5 sm:h-6 sm:w-6" />
                <span>{loading ? 'Processing...' : 'Google Sign Up'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Register;