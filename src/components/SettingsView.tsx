import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Download,
  KeyRound,
  Loader2,
  Moon,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { AgentMessage, AuthUser, CareerOSWorkspace } from '../types/career';
import {
  apiChangePassword,
  apiExportWorkspace,
  apiHealth,
  apiResetWorkspace,
} from '../lib/api';
import type { ThemeMode } from '../lib/theme';

interface SettingsViewProps {
  user: AuthUser;
  theme: ThemeMode;
  onSetTheme: (mode: ThemeMode) => void;
  onWorkspaceReset: (
    workspace: CareerOSWorkspace,
    mentorMessages: AgentMessage[]
  ) => void;
  onNotify: (message: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  theme,
  onSetTheme,
  onWorkspaceReset,
  onNotify,
}) => {
  const [health, setHealth] = useState<{
    ok: boolean;
    geminiConfigured: boolean;
    database: string;
  } | null>(null);
  const [healthLoading, setHealthLoading] = useState(true);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState(false);

  const [exporting, setExporting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiHealth()
      .then((res) => {
        if (active) setHealth(res);
      })
      .catch(() => {
        if (active) setHealth(null);
      })
      .finally(() => {
        if (active) setHealthLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwLoading(true);
    setPwError(null);
    setPwSuccess(false);
    try {
      await apiChangePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setPwSuccess(true);
      onNotify('Password updated securely');
    } catch (err) {
      setPwError(
        err instanceof Error ? err.message : 'Unable to update password.'
      );
    } finally {
      setPwLoading(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setActionError(null);
    try {
      const data = await apiExportWorkspace();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `careeros-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onNotify('Exported complete CareerOS JSON backup');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Export failed.'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleReset = async () => {
    setResetting(true);
    setActionError(null);
    try {
      const res = await apiResetWorkspace();
      onWorkspaceReset(res.workspace, res.mentorMessages);
      setConfirmReset(false);
      onNotify('Workspace reset to clean baseline starter records');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Workspace reset failed.'
      );
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-medium text-indigo-700">
          Settings · Account, Security &amp; Workspace Data
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Account &amp; System Preferences
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
          Manage your CareerOS credentials, export a portable backup of your career records, or reset your workspace to starter defaults.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Account Details & Password */}
        <div className="lg:col-span-6 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Account Identity
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-3.5">
                <div className="text-slate-500">Account Name</div>
                <div className="mt-1 font-medium text-slate-900">
                  {user.name}
                </div>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-3.5">
                <div className="text-slate-500">Email</div>
                <div className="mt-1 font-medium text-slate-900 truncate">
                  {user.email}
                </div>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-3.5 sm:col-span-2">
                <div className="text-slate-500">Workspace Isolation Mode</div>
                <div className="mt-1 font-medium text-slate-900">
                  {user.isDemo
                    ? 'Isolated Demo Sandbox Account'
                    : 'Private Registered Student Account'}
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Appearance
              </h2>
              <p className="text-xs text-slate-500">
                Switch between high-clarity daylight mode and low-glare dark mode across all modules
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onSetTheme('light');
                  onNotify('Switched to Light theme');
                }}
                className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-xs font-medium transition-colors ${
                  theme === 'light'
                    ? 'border-[#4338CA] bg-[#EEF2FF] text-indigo-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Sun className="h-4 w-4 text-amber-500" />
                Light Theme
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetTheme('dark');
                  onNotify('Switched to Dark theme');
                }}
                className={`flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-xs font-medium transition-colors ${
                  theme === 'dark'
                    ? 'border-[#4338CA] bg-[#EEF2FF] text-indigo-900'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Moon className="h-4 w-4 text-indigo-500" />
                Dark Theme
              </button>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-indigo-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Change Password
              </h2>
            </div>

            {user.isDemo ? (
              <p className="text-xs text-slate-500">
                Password updates apply to registered student accounts. Create a registered account on the sign-in screen for permanent password login across devices.
              </p>
            ) : (
              <form onSubmit={handlePasswordChange} className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Current Password
                  </label>
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    New Password (min 8 characters)
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
                  />
                </div>

                {pwError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {pwError}
                  </div>
                )}
                {pwSuccess && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                    Password updated successfully.
                  </div>
                )}

                <button
                  type="submit"
                  disabled={pwLoading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-60"
                >
                  {pwLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : null}
                  Update Password
                </button>
              </form>
            )}
          </section>
        </div>

        {/* Data Portability, Reset & System Health */}
        <div className="lg:col-span-6 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Server &amp; AI Environment
            </h2>
            {healthLoading ? (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Checking backend status...
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3.5">
                  <div className="flex items-center gap-2.5">
                    <Database className="h-4 w-4 text-slate-700" />
                    <div>
                      <div className="font-medium text-slate-900">
                        Persistent Database
                      </div>
                      <div className="text-slate-500">
                        {health?.database ?? 'SQLite relational storage'}
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[#16A34A] font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Connected
                  </span>
                </div>

                <div className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 p-3.5">
                  <div className="flex items-center gap-2.5">
                    <Sparkles className="h-4 w-4 text-indigo-600" />
                    <div>
                      <div className="font-medium text-slate-900">
                        Server-Side Gemini AI
                      </div>
                      <div className="text-slate-500">
                        API keys remain strictly server-side via environment secrets
                      </div>
                    </div>
                  </div>
                  <span
                    className={`font-medium ${
                      health?.geminiConfigured
                        ? 'text-[#16A34A]'
                        : 'text-amber-700'
                    }`}
                  >
                    {health?.geminiConfigured ? 'Configured' : 'Key Missing'}
                  </span>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Data Export &amp; Workspace Reset
            </h2>

            {actionError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {actionError}
              </div>
            )}

            <div className="rounded-lg border border-slate-200 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Export Full Workspace JSON
                </div>
                <div className="text-xs text-slate-500">
                  Download your profile, assessments, roadmap, projects, resume, and applications.
                </div>
              </div>
              <button
                type="button"
                disabled={exporting}
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {exporting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                Download JSON
              </button>
            </div>

            <div className="rounded-lg border border-amber-200 bg-amber-50/40 p-4 space-y-3">
              <div className="flex items-start gap-2.5">
                <ShieldAlert className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    Reset CareerOS Workspace
                  </div>
                  <div className="text-xs text-slate-600">
                    Clears your assessments, custom projects, applications, and mentor history and restores a clean starter baseline.
                  </div>
                </div>
              </div>

              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-xs font-medium text-amber-900 hover:bg-amber-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Workspace
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={resetting}
                    onClick={handleReset}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60"
                  >
                    {resetting ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : null}
                    Confirm Permanent Reset
                  </button>
                  <button
                    type="button"
                    disabled={resetting}
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
