import React, { useState } from 'react';
import { ArrowRight, Check, Compass, Loader2, Sparkles } from 'lucide-react';
import type {
  CareerOSWorkspace,
  DiscoverTrack,
  ModuleId,
  SkillNode,
  StudentProfile,
} from '../types/career';
import { apiRunDiscoverAI, apiSelectDiscoverTrack } from '../lib/api';

interface DiscoverViewProps {
  profile: StudentProfile;
  skills: SkillNode[];
  tracks: DiscoverTrack[];
  onWorkspaceUpdate: (ws: CareerOSWorkspace) => void;
  onNavigate: (module: ModuleId) => void;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  profile,
  skills,
  tracks,
  onWorkspaceUpdate,
  onNavigate,
}) => {
  const [interestsInput, setInterestsInput] = useState(profile.interests.join(', '));
  const [strengthsInput, setStrengthsInput] = useState(profile.strengths.join(', '));
  const [preferencesInput, setPreferencesInput] = useState(
    profile.preferences.join(', ')
  );
  const [experienceInput, setExperienceInput] = useState(profile.experienceSummary);
  const [shortGoal, setShortGoal] = useState(profile.shortTermGoal);
  const [longGoal, setLongGoal] = useState(profile.longTermGoal);
  const [clarityQuestion, setClarityQuestion] = useState(
    'Which technical career path matches my strengths and offers strong internship growth?'
  );
  const [compareMode, setCompareMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDiscover = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await apiRunDiscoverAI({
        degree: profile.degree,
        branch: profile.branch,
        year: profile.year,
        existingSkills: skills.map((s) => s.name),
        interests: interestsInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        strengths: strengthsInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        preferences: preferencesInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        experienceSummary: experienceInput,
        shortTermGoal: shortGoal,
        longTermGoal: longGoal,
        clarityQuestion,
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze career tracks.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectTrack = async (trackId: string) => {
    setSelectingId(trackId);
    setError(null);
    try {
      const res = await apiSelectDiscoverTrack(trackId);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to activate career track.');
    } finally {
      setSelectingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-indigo-700">
            AI Career Discovery Engine
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Discover and compare best-fit career tracks
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            See which skills you already hold, what is missing, realistic projects, and hiring outlook — then compare paths side by side.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setCompareMode(false)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                !compareMode
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Detailed Cards
            </button>
            <button
              type="button"
              onClick={() => setCompareMode(true)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                compareMode
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Compare Paths
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Intake Signal Form */}
        <form
          onSubmit={handleDiscover}
          className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <div className="text-sm font-semibold text-slate-900">
            Discovery Signals
          </div>
          <div className="text-xs text-slate-500">
            {profile.degree} · {profile.branch} · {profile.year}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Interests
            </label>
            <input
              type="text"
              value={interestsInput}
              onChange={(e) => setInterestsInput(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Strengths
            </label>
            <input
              type="text"
              value={strengthsInput}
              onChange={(e) => setStrengthsInput(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Career Preferences
            </label>
            <input
              type="text"
              value={preferencesInput}
              onChange={(e) => setPreferencesInput(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Existing Experience
            </label>
            <textarea
              rows={2}
              value={experienceInput}
              onChange={(e) => setExperienceInput(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Short-Term Goal
            </label>
            <input
              type="text"
              value={shortGoal}
              onChange={(e) => setShortGoal(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Long-Term Goal
            </label>
            <input
              type="text"
              value={longGoal}
              onChange={(e) => setLongGoal(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Decision Question
            </label>
            <textarea
              rows={2}
              value={clarityQuestion}
              onChange={(e) => setClarityQuestion(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none resize-none"
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#4338CA] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Evaluating Career Fit...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Generate Career Recommendations
              </>
            )}
          </button>
        </form>

        {/* Recommendations Display or Side-by-Side Comparison */}
        <div className="lg:col-span-8 space-y-5">
          {compareMode ? (
            <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium w-36">Dimension</th>
                    {tracks.map((t) => (
                      <th key={t.id} className="px-4 py-3 font-semibold text-slate-900">
                        {t.title}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 align-top">
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-600">Why It Fits</td>
                    {tracks.map((t) => (
                      <td key={t.id} className="px-4 py-3 text-slate-700 leading-relaxed">
                        {t.fitReason}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-600">
                      Skills You Have
                    </td>
                    {tracks.map((t) => (
                      <td key={t.id} className="px-4 py-3 text-[#16A34A]">
                        {(t.matchedSkills ?? []).join(' · ') || 'Foundations'}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-600">
                      Missing Skills
                    </td>
                    {tracks.map((t) => (
                      <td key={t.id} className="px-4 py-3 text-[#D97706]">
                        {(t.missingSkills ?? []).join(' · ')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-600">
                      Suggested Projects
                    </td>
                    {tracks.map((t) => (
                      <td key={t.id} className="px-4 py-3 text-slate-700">
                        {(t.suggestedProjects ?? []).join(' · ')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-600">
                      Industry Demand
                    </td>
                    {tracks.map((t) => (
                      <td key={t.id} className="px-4 py-3 text-slate-700 leading-relaxed">
                        {t.industryDemand}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="px-4 py-3 font-medium text-slate-600">Action</td>
                    {tracks.map((t) => {
                      const isActive =
                        t.isActive ||
                        t.title.toLowerCase() === profile.targetRole.toLowerCase();
                      return (
                        <td key={t.id} className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleSelectTrack(t.id)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                              isActive
                                ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200'
                                : 'bg-slate-900 text-white hover:bg-slate-800'
                            }`}
                          >
                            {isActive ? 'Active Target' : 'Select Path'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          ) : (
            <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {tracks.map((track, idx) => {
                const isActive =
                  track.isActive ||
                  track.title.toLowerCase() === profile.targetRole.toLowerCase();
                return (
                  <div key={track.id || idx} className="p-6 space-y-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1">
                        <div className="text-xs text-slate-500">
                          Track 0{idx + 1} · {(track.requiredSkills ?? []).slice(0, 4).join(' · ')}
                        </div>
                        <h2 className="text-lg font-semibold text-slate-900">
                          {track.title}
                        </h2>
                        <p className="text-sm text-slate-600">{track.tagline}</p>
                      </div>

                      <button
                        type="button"
                        disabled={selectingId === track.id}
                        onClick={() => handleSelectTrack(track.id)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                          isActive
                            ? 'bg-emerald-50 text-[#16A34A] border border-emerald-200'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                        }`}
                      >
                        {isActive ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Active Track
                          </>
                        ) : (
                          <>
                            <Compass className="h-3.5 w-3.5" />
                            Set Target &amp; Sync Skills
                          </>
                        )}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 pt-4 text-xs">
                      <div>
                        <div className="font-medium text-slate-500">Why It Matches</div>
                        <p className="mt-1 leading-relaxed text-slate-700">
                          {track.fitReason}
                        </p>
                      </div>
                      <div>
                        <div className="font-medium text-slate-500">Industry Demand</div>
                        <p className="mt-1 leading-relaxed text-slate-700">
                          {track.industryDemand}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                      <div>
                        <span className="font-medium text-[#16A34A]">
                          Skills You Already Have:{' '}
                        </span>
                        <span className="text-slate-700">
                          {(track.matchedSkills ?? []).join(', ') || 'Foundations'}
                        </span>
                      </div>
                      <div>
                        <span className="font-medium text-[#D97706]">
                          Missing Skills to Build:{' '}
                        </span>
                        <span className="text-slate-700">
                          {(track.missingSkills ?? []).join(', ')}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 pt-4 text-xs">
                      <div>
                        <div className="font-medium text-slate-500">
                          Suggested Projects
                        </div>
                        <ul className="mt-1 space-y-1 text-slate-700">
                          {(track.suggestedProjects ?? []).map((p, i) => (
                            <li key={i}>• {p}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="font-medium text-slate-500">
                          Suggested Next Steps
                        </div>
                        <ul className="mt-1 space-y-1 text-slate-700">
                          {(track.nextSteps ?? []).map((s, i) => (
                            <li key={i}>• {s}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {isActive && (
                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => onNavigate('roadmap')}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#4338CA] hover:underline"
                        >
                          Open Personalized Roadmap
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
