import React, { useState } from 'react';
import { Check, Loader2, Save } from 'lucide-react';
import type { StudentProfile } from '../types/career';
import { apiUpdateProfile } from '../lib/api';

interface ProfileViewProps {
  profile: StudentProfile;
  weeklyGoalTarget: number;
  onWorkspaceUpdate: (ws: Awaited<ReturnType<typeof apiUpdateProfile>>['workspace']) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  weeklyGoalTarget,
  onWorkspaceUpdate,
}) => {
  const [form, setForm] = useState({
    name: profile.name,
    college: profile.college,
    degree: profile.degree,
    branch: profile.branch,
    year: profile.year,
    graduationYear: profile.graduationYear,
    targetRole: profile.targetRole,
    weeklyHours: profile.weeklyHours,
    weeklyGoalTarget,
    headline: profile.headline,
    bio: profile.bio,
    github: profile.github,
    linkedin: profile.linkedin,
    portfolioUrl: profile.portfolioUrl,
    interestsText: profile.interests.join(', '),
    strengthsText: profile.strengths.join(', '),
    preferencesText: profile.preferences.join(', '),
    experienceSummary: profile.experienceSummary,
    shortTermGoal: profile.shortTermGoal,
    longTermGoal: profile.longTermGoal,
  });

  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedToast(false);

    try {
      const res = await apiUpdateProfile({
        name: form.name,
        college: form.college,
        degree: form.degree,
        branch: form.branch,
        year: form.year,
        graduationYear: form.graduationYear,
        targetRole: form.targetRole,
        weeklyHours: Number(form.weeklyHours),
        weeklyGoalTarget: Number(form.weeklyGoalTarget),
        headline: form.headline,
        bio: form.bio,
        github: form.github,
        linkedin: form.linkedin,
        portfolioUrl: form.portfolioUrl,
        interests: form.interestsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        strengths: form.strengthsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        preferences: form.preferencesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        experienceSummary: form.experienceSummary,
        shortTermGoal: form.shortTermGoal,
        longTermGoal: form.longTermGoal,
      });
      onWorkspaceUpdate(res.workspace);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-medium text-indigo-700">
          My Career Profile
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
          Academic context, career goals, and engineering identity
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Every CareerOS AI service — Discovery, Roadmap, ATS Audit, and Mentor — uses this saved record as its source of truth.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Academic & Target Identity */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900">
            Academic &amp; Target Role
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Full Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                College / University
              </label>
              <input
                type="text"
                value={form.college}
                onChange={(e) => setForm({ ...form, college: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Degree
              </label>
              <input
                type="text"
                value={form.degree}
                onChange={(e) => setForm({ ...form, degree: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Branch / Specialization
              </label>
              <input
                type="text"
                value={form.branch}
                onChange={(e) => setForm({ ...form, branch: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Current Year / Status
              </label>
              <select
                value={form.year}
                onChange={(e) => setForm({ ...form, year: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              >
                <option value="1st Year">1st Year</option>
                <option value="2nd Year">2nd Year</option>
                <option value="3rd Year">3rd Year</option>
                <option value="4th Year">4th Year</option>
                <option value="Recent Graduate">Recent Graduate</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Target Career Role
              </label>
              <input
                type="text"
                value={form.targetRole}
                onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Goals, Preferences & Study Pace */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900">
            Goals, Strengths &amp; Study Commitment
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Short-Term Goal (3–6 Months)
              </label>
              <input
                type="text"
                value={form.shortTermGoal}
                onChange={(e) => setForm({ ...form, shortTermGoal: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Long-Term Goal (2–5 Years)
              </label>
              <input
                type="text"
                value={form.longTermGoal}
                onChange={(e) => setForm({ ...form, longTermGoal: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Interests (comma-separated)
              </label>
              <input
                type="text"
                value={form.interestsText}
                onChange={(e) => setForm({ ...form, interestsText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Core Strengths
              </label>
              <input
                type="text"
                value={form.strengthsText}
                onChange={(e) => setForm({ ...form, strengthsText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Work Preferences
              </label>
              <input
                type="text"
                value={form.preferencesText}
                onChange={(e) => setForm({ ...form, preferencesText: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Weekly Study Hours
              </label>
              <input
                type="number"
                min={2}
                max={60}
                value={form.weeklyHours}
                onChange={(e) =>
                  setForm({ ...form, weeklyHours: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Weekly Tasks Goal
              </label>
              <input
                type="number"
                min={1}
                max={25}
                value={form.weeklyGoalTarget}
                onChange={(e) =>
                  setForm({ ...form, weeklyGoalTarget: Number(e.target.value) })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Graduation Year
              </label>
              <input
                type="text"
                value={form.graduationYear}
                onChange={(e) =>
                  setForm({ ...form, graduationYear: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Existing Experience &amp; Activities
            </label>
            <textarea
              rows={2}
              value={form.experienceSummary}
              onChange={(e) =>
                setForm({ ...form, experienceSummary: e.target.value })
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none resize-none"
            />
          </div>
        </section>

        {/* Public Links & Summary */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <h2 className="text-base font-semibold text-slate-900">
            Developer Links &amp; Bio
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                GitHub
              </label>
              <input
                type="text"
                value={form.github}
                onChange={(e) => setForm({ ...form, github: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                LinkedIn
              </label>
              <input
                type="text"
                value={form.linkedin}
                onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono focus:border-indigo-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Portfolio URL
              </label>
              <input
                type="text"
                value={form.portfolioUrl}
                onChange={(e) =>
                  setForm({ ...form, portfolioUrl: e.target.value })
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono focus:border-indigo-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Headline
            </label>
            <input
              type="text"
              value={form.headline}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Bio
            </label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none resize-none"
            />
          </div>
        </section>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="flex items-center justify-end gap-3">
          {savedToast && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#16A34A]">
              <Check className="h-4 w-4" />
              Profile saved to database
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-[#4338CA] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#3730A3] disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Career Profile
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
