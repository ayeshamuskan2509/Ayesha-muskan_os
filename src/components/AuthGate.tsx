import React, { useState } from 'react';
import { ArrowRight, Compass, Loader2, Moon, ShieldCheck, Sun } from 'lucide-react';
import {
  apiDemoLogin,
  apiLogin,
  apiRegister,
  type AuthSessionResponse,
} from '../lib/api';
import type { ThemeMode } from '../lib/theme';

interface AuthGateProps {
  onAuthenticated: (session: AuthSessionResponse) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  geminiConfigured?: boolean;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  onAuthenticated,
  theme,
  onToggleTheme,
  geminiConfigured = true,
}) => {
  const [mode, setMode] = useState<'signin' | 'register'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const session =
        mode === 'register'
          ? await apiRegister({ name, email, password })
          : await apiLogin({ email, password });
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleLaunchDemo = async () => {
    setDemoLoading(true);
    setError(null);
    try {
      const session = await apiDemoLogin('Ayesha Muskan');
      onAuthenticated(session);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start demo session.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7FB] flex items-center justify-center p-4 sm:p-6 relative">
      <button
        type="button"
        onClick={onToggleTheme}
        aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        className="fixed top-4 right-4 sm:top-5 sm:right-5 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 shadow-xs"
      >
        {theme === 'dark' ? (
          <>
            <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
            <span>Light Mode</span>
          </>
        ) : (
          <>
            <Moon className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            <span>Dark Mode</span>
          </>
        )}
      </button>

      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        {/* Left Context Panel */}
        <div className="lg:col-span-5 bg-[#0F172A] dark:bg-[#121c34] text-white p-8 flex flex-col justify-between space-y-8 border-b lg:border-b-0 lg:border-r border-slate-800">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-indigo-300 text-xs font-medium">
              <Compass className="h-4 w-4" aria-hidden="true" />
              <span>Ayesha Muskan OS · CareerOS</span>
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-balance">
              Personal Career Operating System for clarity and execution
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              Unite career discovery, skill assessments, adaptive roadmaps, project builds, portfolio identity, and placement preparation in one persistent workspace.
            </p>
          </div>

          <div className="space-y-3 border-t border-slate-800 pt-5 text-xs text-slate-300">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>User-isolated records persisted in relational SQLite storage.</span>
            </div>
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Explainable readiness scoring grounded strictly in completed work.</span>
            </div>
            {!geminiConfigured && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-200">
                Running in local workspace mode: core planning, assessments, tasks, and portfolio tools are active even without a Gemini API key.
              </div>
            )}
          </div>
        </div>

        {/* Right Auth Panel */}
        <div className="lg:col-span-7 p-6 sm:p-8 space-y-6">
          <div role="tablist" aria-label="Authentication mode" className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === 'signin'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ayesha Muskan"
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Email Address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@college.edu"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={8}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            {error && (
              <div
                role="alert"
                aria-live="polite"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || demoLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#4338CA] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#3730A3] disabled:opacity-60 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{mode === 'register' ? 'Creating Workspace...' : 'Signing In...'}</span>
                </>
              ) : (
                <>
                  <span>{mode === 'register' ? 'Create Account' : 'Sign In to Workspace'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <div className="border-t border-slate-200 pt-5 space-y-2.5">
            <div className="text-xs text-slate-500">
              Want to explore immediately in an isolated demo workspace?
            </div>
            <button
              type="button"
              onClick={handleLaunchDemo}
              disabled={loading || demoLoading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60 transition-colors"
            >
              {demoLoading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Provisioning Demo Workspace...</span>
                </>
              ) : (
                <span>Launch Demo Student Workspace</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
