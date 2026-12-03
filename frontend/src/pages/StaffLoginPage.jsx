import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { getStaffToken, staffLogin } from '../services/api';

export default function StaffLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/qr-codes';

  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  // If already authenticated, go straight to Staff Portal
  useEffect(() => {
    if (getStaffToken()) {
      navigate(redirectTo, { replace: true });
    }
  }, [navigate, redirectTo]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await staffLogin(username.trim(), password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Invalid username or password');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center pt-20 pb-16 px-4 sm:px-6 animate-fade-in">
      <div className="w-full max-w-md">
        <div className="bg-white dark:bg-museum-card border border-gray-200 dark:border-slate-700 rounded-3xl shadow-museum p-8 space-y-6">

          {/* Branding & Header */}
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl
              bg-gradient-to-br from-primary-500 to-primary-700
              text-white text-2xl font-black shadow-lg shadow-primary-500/30 mb-1">
              🔐
            </div>
            <p className="text-[11px] font-black tracking-museum text-primary-500 uppercase">
              Nehru Science Centre
            </p>
            <h1 className="text-2xl font-black text-gray-900 dark:text-slate-50 tracking-tight">
              Staff Portal Sign-In
            </h1>
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Sign in to access QR Code Generation, Exhibit CMS, and Visitor Analytics.
            </p>
          </div>

          {/* Sign-In Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="staff-username"
                className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5"
              >
                Username
              </label>
              <input
                id="staff-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter staff username"
                required
                className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-slate-600
                  bg-gray-50 dark:bg-museum-dark text-gray-900 dark:text-slate-100 text-sm
                  focus:outline-none focus:border-primary-500 transition-colors"
              />
            </div>

            <div>
              <label
                htmlFor="staff-password"
                className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <input
                  id="staff-password"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter staff password"
                  required
                  className="w-full px-4 py-3 pr-11 rounded-xl border border-gray-200 dark:border-slate-600
                    bg-gray-50 dark:bg-museum-dark text-gray-900 dark:text-slate-100 text-sm
                    focus:outline-none focus:border-primary-500 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-3 text-sm text-gray-400 hover:text-gray-600 dark:hover:text-slate-200"
                >
                  {showPass ? '🙈' : '👁'}
                </button>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40 text-xs text-red-600 dark:text-red-300 font-semibold">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-primary-500 text-white font-bold text-sm
                hover:bg-primary-600 active:scale-[0.99] transition-all duration-200
                shadow-museum disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in…' : 'Sign In to Staff Portal'}
            </button>
          </form>

          {/* Back to Visitor View */}
          <div className="pt-2 border-t border-gray-100 dark:border-slate-700/70 text-center">
            <Link
              to="/"
              className="text-xs font-semibold text-gray-500 dark:text-slate-400 hover:text-primary-500 transition-colors"
            >
              ← Return to Visitor Guide
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
}
