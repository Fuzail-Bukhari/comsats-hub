import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuthStore } from '../stores/authStore';
import { UserPlus } from 'lucide-react';

const Register: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [verificationSent, setVerificationSent] = useState(false);
  const navigate = useNavigate();
  const { setSession, setProfile } = useAuthStore();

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

  const handleProfileCreation = async () => {
    try {
      // Check if the user exists and is verified
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;

      const user = sessionData?.session?.user;
      if (!user) {
        throw new Error('User session not found.');
      }

      // Check for email verification
      const { data: authUser, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;

      if (!authUser.user?.email_confirmed_at) {
        throw new Error('Please verify your email before proceeding.');
      }

      // Check if profile already exists
      const { data: existingProfile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();

      if (profileError && profileError.code !== 'PGRST116') { // PGRST116 is "not found" error
        throw profileError;
      }

      // Only create profile if it doesn't exist
      if (!existingProfile) {
        const { data: profile, error: insertError } = await supabase
          .from('profiles')
          .insert([
            {
              id: user.id,
              email: user.email,
              full_name: user.user_metadata?.full_name || fullName,
              is_admin: false,
            },
          ])
          .select()
          .single();

        if (insertError) throw insertError;
        setProfile(profile);
      } else {
        setProfile(existingProfile);
      }

      setSession(sessionData.session);
      navigate('/');
    } catch (err: any) {
      console.error('Profile creation error:', err);
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-primaryBg flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md z-20">
        <div className="flex justify-center">
          <UserPlus className="h-12 w-12 text-accentColor" />
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-textPrimary">
          Create a new account
        </h2>
        <p className="mt-2 text-center text-sm text-textSecondary">
          Or{' '}
          <Link
            to="/login"
            className="font-medium text-accentColor hover:text-blue-700 transition-colors duration-200"
          >
            sign in to your account
          </Link>
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md z-20">
        <div className="bg-secondaryBg py-8 px-4 shadow-xl sm:rounded-2xl sm:px-10">
          {verificationSent ? (
            <div className="space-y-6">
              <div className="bg-green-100 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm">
                A verification email has been sent to <span className="font-medium">{email}</span>. Please verify your email to complete the registration.
              </div>
              <button
                onClick={handleProfileCreation}
                className="w-full py-2 px-4 rounded-lg font-medium bg-accentColor text-textTertiary hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accentColor transition-colors duration-200"
              >
                I have verified my email
              </button>
            </div>
          ) : (
            <form className="space-y-6" onSubmit={handleRegister}>
              {error && (
                <div className="bg-red-100 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="fullName" className="block text-sm font-medium text-textSecondary">
                  Full name
                </label>
                <div className="mt-1">
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="block w-full px-3 py-2 rounded-lg border border-quaternaryBg bg-primaryBg text-textPrimary placeholder-textSecondary focus:outline-none focus:ring-2 focus:ring-accentColor focus:border-transparent transition duration-200"
                  />
                </div>
              </div>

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
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="block w-full px-3 py-2 rounded-lg border border-quaternaryBg bg-primaryBg text-textPrimary placeholder-textSecondary focus:outline-none focus:ring-2 focus:ring-accentColor focus:border-transparent transition duration-200"
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2 px-4 rounded-lg font-medium bg-accentColor text-textTertiary hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-accentColor disabled:opacity-50 transition-colors duration-200"
                >
                  {loading ? 'Creating account...' : 'Create account'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Register;