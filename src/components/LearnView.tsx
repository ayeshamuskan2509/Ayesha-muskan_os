import React, { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import type {
  CareerOSWorkspace,
  DifficultyLevel,
  LearningResourceItem,
  SkillNode,
} from '../types/career';
import {
  apiAddLearningResource,
  apiGenerateSkillSprint,
  apiSearchLearningResources,
  apiUpdateLearningResource,
} from '../lib/api';

interface LearnViewProps {
  targetRole: string;
  skills: SkillNode[];
  resources: LearningResourceItem[];
  onWorkspaceUpdate: (ws: CareerOSWorkspace) => void;
}

const LEVELS: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export const LearnView: React.FC<LearnViewProps> = ({
  targetRole,
  skills,
  resources,
  onWorkspaceUpdate,
}) => {
  const [levelFilter, setLevelFilter] = useState<'All' | DifficultyLevel>('All');
  const [selectedSkillId, setSelectedSkillId] = useState<string>(skills[0]?.id ?? '');
  const [searchSkill, setSearchSkill] = useState(skills[2]?.name || 'PostgreSQL');
  const [searchLevel, setSearchLevel] = useState<DifficultyLevel>('Intermediate');
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<{
    guidance: string;
    verifiedLinks: { title: string; uri: string }[];
  } | null>(null);
  const [loadingSprint, setLoadingSprint] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedSkill = skills.find((s) => s.id === selectedSkillId) ?? skills[0];
  const visibleResources =
    levelFilter === 'All'
      ? resources
      : resources.filter((r) => r.level === levelFilter);

  const handleSearchVerified = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchSkill.trim()) return;
    setSearching(true);
    setError(null);
    try {
      const res = await apiSearchLearningResources({
        skillName: searchSkill.trim(),
        level: searchLevel,
      });
      setSearchResult(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to search verified resources.'
      );
    } finally {
      setSearching(false);
    }
  };

  const handleSaveVerifiedLink = async (link: { title: string; uri: string }) => {
    try {
      const res = await apiAddLearningResource({
        title: link.title,
        skillName: searchSkill,
        level: searchLevel,
        format: 'Documentation',
        url: link.uri,
        estimatedHours: 6,
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save resource.');
    }
  };

  const handleGenerateSprint = async () => {
    if (!selectedSkill) return;
    setLoadingSprint(true);
    setError(null);
    try {
      const res = await apiGenerateSkillSprint(selectedSkill.id);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate study sprint.');
    } finally {
      setLoadingSprint(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-medium text-indigo-700">
          AI Upskilling Center · Learning Hub
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
          Verified learning paths organized by skill and difficulty
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Discover real official documentation, certifications, and courses using Search-grounded lookup, track hours, and run focused skill sprints for {targetRole}.
        </p>
      </div>

      {/* Search Grounded Resource Discovery */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <form onSubmit={handleSearchVerified} className="space-y-3">
          <div className="text-sm font-semibold text-slate-900">
            Find Verified Resources (Google Search Grounded)
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="text"
              value={searchSkill}
              onChange={(e) => setSearchSkill(e.target.value)}
              placeholder="Skill or topic (e.g., System Design, PostgreSQL, Docker)"
              className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
            <select
              value={searchLevel}
              onChange={(e) => setSearchLevel(e.target.value as DifficultyLevel)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
            >
              {LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={searching}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {searching ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Searching Web...
                </>
              ) : (
                <>
                  <Search className="h-3.5 w-3.5" />
                  Find Verified Links
                </>
              )}
            </button>
          </div>
        </form>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        {searchResult && (
          <div className="border-t border-slate-100 pt-4 space-y-3">
            <p className="text-xs leading-relaxed text-slate-700 whitespace-pre-wrap">
              {searchResult.guidance}
            </p>
            {searchResult.verifiedLinks.length > 0 && (
              <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                {searchResult.verifiedLinks.map((lnk, idx) => (
                  <div
                    key={idx}
                    className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <a
                      href={lnk.uri}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-indigo-700 hover:underline flex items-center gap-1.5 truncate"
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{lnk.title}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleSaveVerifiedLink(lnk)}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <Plus className="h-3 w-3" />
                      Save to Hub
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Main Split: Verified Resource Library + Skill Study Sprint */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(['All', ...LEVELS] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setLevelFilter(lvl)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    levelFilter === lvl
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
            <span className="text-xs text-slate-500 tabular-nums">
              {visibleResources.filter((r) => r.status === 'completed').length} /{' '}
              {visibleResources.length} completed
            </span>
          </div>

          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            {visibleResources.map((res) => (
              <div
                key={res.id}
                className="p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1 min-w-0">
                  <div className="text-[11px] text-slate-500">
                    {res.level} · {res.format} · {res.skillName} ·{' '}
                    <span className="font-mono tabular-nums">{res.estimatedHours}h</span>
                  </div>
                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:text-indigo-700"
                  >
                    <span className="truncate">{res.title}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </a>
                </div>

                <select
                  value={res.status}
                  onChange={async (e) => {
                    const updated = await apiUpdateLearningResource(res.id, {
                      status: e.target.value as LearningResourceItem['status'],
                    });
                    onWorkspaceUpdate(updated.workspace);
                  }}
                  aria-label={`Progress for ${res.title}`}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 shrink-0"
                >
                  <option value="not_started">Not Started</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Focused Skill Sprint */}
        <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="space-y-3 border-b border-slate-100 pb-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                AI Study Sprint Coach
              </h2>
              <select
                value={selectedSkill?.id || ''}
                onChange={(e) => setSelectedSkillId(e.target.value)}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800"
              >
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={loadingSprint || !selectedSkill}
              onClick={handleGenerateSprint}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {loadingSprint ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Building Study Sprint...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Generate Sprint for {selectedSkill?.name}
                </>
              )}
            </button>
          </div>

          {!selectedSkill?.studyPlan ? (
            <div className="py-8 text-center space-y-2">
              <BookOpen className="mx-auto h-7 w-7 text-slate-300" />
              <p className="text-xs text-slate-500">
                Generate a tailored objective, core concepts, and practice exercise for any skill in your matrix.
              </p>
            </div>
          ) : (
            <div className="space-y-4 text-xs">
              <div>
                <div className="font-medium text-slate-500">Objective</div>
                <p className="mt-1 text-slate-800 leading-relaxed">
                  {selectedSkill.studyPlan.objective}
                </p>
              </div>
              <div>
                <div className="font-medium text-slate-500 mb-1.5">
                  Core Concepts
                </div>
                <ul className="space-y-1 text-slate-700">
                  {selectedSkill.studyPlan.coreConcepts.map((c, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 mt-0.5 shrink-0" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                <div className="font-medium text-slate-700 mb-1">
                  Hands-On Practice Exercise
                </div>
                <p className="text-slate-600 leading-relaxed">
                  {selectedSkill.studyPlan.practiceExercise}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
