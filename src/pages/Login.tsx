import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import { Eye, EyeOff, LogIn } from 'lucide-react';
import { FcGoogle } from 'react-icons/fc';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [showPassword, setShowPassword] = useState(false); // Show password toggle
  const navigate = useNavigate();
  const { session, setSession, setProfile } = useAuthStore();

  useEffect(() => {
    let timer: number;
    if (countdown > 0) {
      timer = window.setInterval(() => {
        setCountdown(c => Math.max(0, c - 1));
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [countdown]);

  useEffect(() => {
    // Redirect if already signed in (e.g., after Google OAuth sign-in)
    if (session) {
      navigate('/');
    }
  }, [session, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');

      // 1. Authenticate user
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('No user returned');

      // 2. Get profile and check if banned
      const { data: existingProfile, error: profileError } = await supabase
        .from('profiles')
        .select('id, email, full_name, is_admin, banned')
        .eq('id', authData.user.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (!existingProfile) {
        // Create a new profile if it doesn't exist
        const { data: newProfile, error: createError } = await supabase
          .from('profiles')
          .upsert([
            {
              id: authData.user.id,
              email: authData.user.email,
              full_name: authData.user.user_metadata?.full_name || '',
              is_admin: false,
              banned: false,
              updated_at: new Date().toISOString(),
            }
          ])
          .select('id, email, full_name, is_admin, banned')
          .single();

        if (createError) throw createError;
        setProfile(newProfile);
      } else {
        setProfile(existingProfile);
      }

      // 3. Check if the user is banned
      if (existingProfile?.banned) {
        throw new Error('Your account is banned.');
      }

      // 4. Set session (App.tsx will handle redirect)
      setSession(authData.session);

    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoadingGoogle(true);

    try {
      // Sign in with Google OAuth
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin, // Redirect to the current origin after login
        },
      });

      if (error) throw error;

      // Fetch the session after Google sign-in
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;

      const user = sessionData.session?.user;
      // if (!user){
      //   throw new Error('No user returned');
      // }

      const { data: existingProfile, error: profileError } = await supabase
        .from('profiles')
        .select('id, email, full_name, is_admin, banned')
        .eq('id', user?.id)
        .maybeSingle();

      if (profileError) throw profileError;

      if (!existingProfile) {
        // Create a new profile if it doesn't exist
        const { data: newProfile, error: createError } = await supabase
          .from('profiles')
          .upsert([
            {
              id: user?.id,
              email: user?.email,
              full_name: user?.user_metadata?.full_name || '',
              is_admin: false,
              banned: false,
              updated_at: new Date().toISOString(),
            }
          ])
          .select('id, email, full_name, is_admin, banned')
          .single();

        if (createError) throw createError;
        setProfile(newProfile);
      } else {
        setProfile(existingProfile);
      }

      // Check if the user is banned
      if (existingProfile?.banned) {
        throw new Error('Your account is banned.');
      }

      // Set session (App.tsx will handle redirect)
      setSession(sessionData.session);

    } catch (err: any) {
      console.error('Google sign-in error:', err);
      setError(err.message || 'Failed to sign in with Google');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (countdown > 0) {
        throw new Error(`Please wait ${countdown} seconds before requesting another reset link.`);
      }

      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (error) {
        if (error.status === 429) {
          setCountdown(12); // Set countdown for 12 seconds as per the error message
          throw new Error('Please wait before requesting another reset link.');
        }
        throw error;
      }

      setResetSent(true);
      setCountdown(12); // Set cooldown period after successful send
    } catch (err: any) {
      console.error('Password reset error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-primaryBg flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md z-20">
        <div className="flex justify-center">
          <LogIn className="h-12 w-12 text-accentColor" />
        </div>
        <h2 className="mt-6 text-center text-2xl sm:text-3xl font-bold text-textPrimary">
          {resetMode ? 'Reset your password' : 'Sign in to your account'}
        </h2>
        <p className="mt-2 text-center text-sm text-textSecondary">
          Or{' '}
          <Link
            to="/register"
            className="font-medium text-accentColor hover:text-accentColorHover transition-colors"
          >
            create a new account
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-20">
        <div className="bg-secondaryBg py-8 px-4 shadow-xl sm:rounded-2xl sm:px-10">
          {resetMode ? (
            <form className="space-y-6" onSubmit={handlePasswordReset}>
              {/* ... [keep reset password form] ... */}
            </form>
          ) : (
            <>
              <form className="space-y-6" onSubmit={handleLogin}>
                {error && (
                  <div className="bg-errorBg border border-errorBg text-errorText px-4 py-3 rounded-lg text-sm">
                    {error}
                  </div>
                )}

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
                      onChange={(e) => setPassword(e.target.value)}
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
                </div>

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(true);
                      setError('');
                    }}
                    className="text-sm font-medium text-accentColor hover:text-accentColorHover transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 rounded-lg font-medium bg-accentColor text-textTertiary hover:bg-accentColorHover focus:ring-2 focus:ring-offset-2 focus:ring-accentColor disabled:opacity-50 transition-colors"
                >
                  {loading ? 'Signing in...' : 'Sign in'}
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

              {/* Google Sign-In */}
              <button
                onClick={handleGoogleSignIn}
                disabled={loadingGoogle}
                className="w-full py-3 px-4 rounded-lg font-medium bg-primaryBg text-textPrimary border border-quaternaryBg hover:border-accentColor focus:ring-2 focus:ring-accentColor disabled:opacity-50 transition-all flex items-center justify-center gap-3"
              >
                <FcGoogle className="h-5 w-5 sm:h-6 sm:w-6" />
                <span>{loadingGoogle ? 'Processing...' : 'Google Sign In'}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;