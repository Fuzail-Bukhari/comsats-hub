import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import { LogIn } from 'lucide-react';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const navigate = useNavigate();
  const { setSession, setProfile } = useAuthStore();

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
          .upsert([  // Use upsert to insert or update the profile
            {
              id: authData.user.id,
              email: authData.user.email,
              full_name: authData.user.user_metadata?.full_name || '',
              is_admin: false,
              banned: false,  // Default to not banned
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

      // 4. Set session and redirect
      setSession(authData.session);
      navigate('/');

    } catch (err: any) {
      console.error('Login error:', err);
      setError(err.message);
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
    <div className="min-h-screen bg-primaryBg flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md z-20">
        <div className="flex justify-center">
          <LogIn className="h-12 w-12 text-accentColor" />
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-textPrimary">
          {resetMode ? 'Reset your password' : 'Sign in to your account'}
        </h2>
        <p className="mt-2 text-center text-sm text-textSecondary">
          Or{' '}
          <Link 
            to="/register" 
            className="font-medium text-accentColor hover:text-blue-700 transition-colors duration-200"
          >
            create a new account
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-20">
        <div className="bg-secondaryBg py-8 px-4 shadow-xl sm:rounded-2xl sm:px-10">
          {resetMode ? (
            <form className="space-y-6" onSubmit={handlePasswordReset}>
              {error && (
                <div className="bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              {resetSent ? (
                <div className="bg-green-100 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
                  Check your email for the password reset link
                </div>
              ) : (
                <>
                  <div>
                    <label htmlFor="email" className="block text-sm font-medium text-textSecondary">
                      Email address
                    </label>
                    <div className="mt-1">
                      <input
                        id="email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="block w-full px-3 py-2 rounded-lg border border-quaternaryBg bg-primaryBg text-textPrimary placeholder-textSecondary focus:outline-none focus:ring-2 focus:ring-accentColor focus:border-transparent transition duration-200"
                      />
                    </div>
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={loading || countdown > 0}
                      className="w-full py-2 px-4 rounded-lg font-medium bg-accentColor text-textTertiary hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accentColor disabled:opacity-50 transition-colors duration-200"
                    >
                      {loading ? 'Sending...' : countdown > 0 ? `Wait ${countdown}s` : 'Send Reset Link'}
                    </button>
                  </div>
                </>
              )}

              <div className="text-sm text-center">
                <button
                  type="button"
                  onClick={() => {
                    setResetMode(false);
                    setError('');
                    setResetSent(false);
                  }}
                  className="font-medium text-accentColor hover:text-blue-700 transition-colors duration-200"
                >
                  Back to sign in
                </button>
              </div>
            </form>
          ) : (
            <form className="space-y-6" onSubmit={handleLogin}>
              {error && (
                <div className="bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-textSecondary">
                  Email address
                </label>
                <div className="mt-1">
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full px-3 py-2 rounded-lg border border-quaternaryBg bg-primaryBg text-textPrimary placeholder-textSecondary focus:outline-none focus:ring-2 focus:ring-accentColor focus:border-transparent transition duration-200"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-textSecondary">
                  Password
                </label>
                <div className="mt-1">
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full px-3 py-2 rounded-lg border border-quaternaryBg bg-primaryBg text-textPrimary placeholder-textSecondary focus:outline-none focus:ring-2 focus:ring-accentColor focus:border-transparent transition duration-200"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div className="text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(true);
                      setError('');
                    }}
                    className="font-medium text-accentColor hover:text-blue-700 transition-colors duration-200"
                  >
                    Forgot your password?
                  </button>
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2 px-4 rounded-lg font-medium bg-accentColor text-textTertiary hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accentColor disabled:opacity-50 transition-colors duration-200"
                >
                  {loading ? 'Signing in...' : 'Sign in'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;