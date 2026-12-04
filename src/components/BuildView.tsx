import React, { useState } from 'react';
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  FolderGit2,
  Loader2,
  MessageSquareCode,
  Plus,
  Sparkles,
} from 'lucide-react';
import type {
  CareerOSWorkspace,
  DifficultyLevel,
  ProjectItem,
} from '../types/career';
import {
  apiAddManualProject,
  apiGenerateProject,
  apiReviewProject,
  apiUpdateProject,
} from '../lib/api';

interface BuildViewProps {
  targetRole: string;
  projects: ProjectItem[];
  onWorkspaceUpdate: (ws: CareerOSWorkspace) => void;
}

const DIFFICULTIES: DifficultyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export const BuildView: React.FC<BuildViewProps> = ({
  targetRole,
  projects,
  onWorkspaceUpdate,
}) => {
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('Intermediate');
  const [focusDomain, setFocusDomain] = useState(
    'Developer productivity, campus systems, or applied AI tooling'
  );
  const [generating, setGenerating] = useState(false);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const [showManual, setShowManual] = useState(false);
  const [manualTitle, setManualTitle] = useState('');
  const [manualSummary, setManualSummary] = useState('');
  const [manualStack, setManualStack] = useState('TypeScript, React, SQLite');
  const [manualRepo, setManualRepo] = useState('');

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    try {
      const res = await apiGenerateProject({ difficulty, focusDomain });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate project idea.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleAddManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim() || !manualSummary.trim()) return;
    setError(null);
    try {
      const res = await apiAddManualProject({
        title: manualTitle.trim(),
        difficulty,
        summary: manualSummary.trim(),
        problemStatement: manualSummary.trim(),
        architectureNotes: 'Student-designed system architecture.',
        stack: manualStack
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        repoUrl: manualRepo.trim() || undefined,
      });
      onWorkspaceUpdate(res.workspace);
      setManualTitle('');
      setManualSummary('');
      setManualRepo('');
      setShowManual(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save project.');
    }
  };

  const handleReviewProject = async (projectId: string) => {
    setReviewingId(projectId);
    setError(null);
    try {
      const res = await apiReviewProject(projectId);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to review project.'
      );
    } finally {
      setReviewingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-indigo-700">
            AI Project Lab
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Scope, build, and review portfolio-grade projects
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Generate Beginner, Intermediate, or Advanced blueprints aligned to {targetRole}, track implementation milestones, link GitHub repos, and request an engineering review.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowManual((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Existing Project
        </button>
      </div>

      {/* AI Project Architect Bar */}
      <form
        onSubmit={handleGenerate}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">
              Difficulty Tier
            </label>
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {DIFFICULTIES.map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setDifficulty(lvl)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    difficulty === lvl
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Domain or Problem Focus
            </label>
            <input
              type="text"
              value={focusDomain}
              onChange={(e) => setFocusDomain(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={generating}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {generating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Architecting...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Generate Project Plan
              </>
            )}
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {error}
          </div>
        )}
      </form>

      {showManual && (
        <form
          onSubmit={handleAddManual}
          className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
        >
          <div className="text-sm font-semibold text-slate-900">
            Register Your Own Project
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <input
              type="text"
              required
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="Project Title"
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
            />
            <input
              type="text"
              value={manualStack}
              onChange={(e) => setManualStack(e.target.value)}
              placeholder="Tech stack (comma-separated)"
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
            />
            <input
              type="url"
              value={manualRepo}
              onChange={(e) => setManualRepo(e.target.value)}
              placeholder="GitHub repository URL (optional)"
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <textarea
            rows={2}
            required
            value={manualSummary}
            onChange={(e) => setManualSummary(e.target.value)}
            placeholder="Brief problem statement and implementation summary..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none resize-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowManual(false)}
              className="rounded-lg px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              Save Project
            </button>
          </div>
        </form>
      )}

      {/* Projects List */}
      <div className="space-y-6">
        {projects.map((project) => {
          const doneCount = project.milestones.filter((m) => m.done).length;
          return (
            <article
              key={project.id}
              className="rounded-xl border border-slate-200 bg-white overflow-hidden"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                <div className="lg:col-span-4 border-b border-slate-200 lg:border-b-0 lg:border-r bg-slate-50">
                  {project.imageUrl && !brokenImages[project.id] ? (
                    <img
                      src={project.imageUrl}
                      alt={project.title}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [project.id]: true }))
                      }
                      className="h-56 w-full object-cover lg:h-full"
                    />
                  ) : (
                    <div className="flex h-56 lg:h-full flex-col justify-between p-6 bg-slate-100/70">
                      <FolderGit2 className="h-7 w-7 text-slate-400" />
                      <div className="space-y-1.5">
                        <div className="text-xs font-medium text-slate-500">
                          Architecture Blueprint
                        </div>
                        <p className="text-xs leading-relaxed text-slate-700">
                          {project.architectureNotes}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-8 p-6 space-y-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                      <div className="text-xs text-slate-500">
                        {project.difficulty} · {project.stack.join(' · ')}
                      </div>
                      <h2 className="text-lg font-semibold text-slate-900">
                        {project.title}
                      </h2>
                      <p className="text-sm text-slate-600">{project.summary}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={reviewingId === project.id}
                        onClick={() => handleReviewProject(project.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-[#EEF2FF] px-3 py-1.5 text-xs font-medium text-indigo-800 hover:bg-indigo-100 disabled:opacity-60 whitespace-nowrap"
                      >
                        {reviewingId === project.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <MessageSquareCode className="h-3.5 w-3.5" />
                        )}
                        AI Review
                      </button>

                      <select
                        value={project.status}
                        onChange={async (e) => {
                          const res = await apiUpdateProject(project.id, {
                            status: e.target.value as ProjectItem['status'],
                          });
                          onWorkspaceUpdate(res.workspace);
                        }}
                        aria-label={`Status for ${project.title}`}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                      >
                        <option value="planned">Planned</option>
                        <option value="building">In Progress</option>
                        <option value="shipped">Shipped</option>
                      </select>
                    </div>
                  </div>

                  {/* Objectives & Criteria */}
                  {(project.learningObjectives.length > 0 ||
                    project.evaluationCriteria.length > 0) && (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 pt-4 text-xs">
                      <div>
                        <div className="font-medium text-slate-500 mb-1">
                          Learning Objectives
                        </div>
                        <ul className="space-y-1 text-slate-700">
                          {project.learningObjectives.map((obj, idx) => (
                            <li key={idx}>• {obj}</li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="font-medium text-slate-500 mb-1">
                          Evaluation Criteria
                        </div>
                        <ul className="space-y-1 text-slate-700">
                          {project.evaluationCriteria.map((cr, idx) => (
                            <li key={idx}>• {cr}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* Milestones */}
                  <div className="border-t border-slate-100 pt-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        Step-by-Step Milestones
                      </span>
                      <span className="font-mono text-slate-500 tabular-nums">
                        {doneCount} / {project.milestones.length} done
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {project.milestones.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={async () => {
                            const updated = project.milestones.map((item) =>
                              item.id === m.id
                                ? { ...item, done: !item.done }
                                : item
                            );
                            const res = await apiUpdateProject(project.id, {
                              milestones: updated,
                            });
                            onWorkspaceUpdate(res.workspace);
                          }}
                          className="flex items-start gap-2 text-left text-xs text-slate-700 hover:text-slate-900"
                        >
                          {m.done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A] mt-0.5" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-slate-300 mt-0.5" />
                          )}
                          <span
                            className={m.done ? 'line-through text-slate-400' : ''}
                          >
                            {m.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Repo / Demo Inputs */}
                  <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        defaultValue={project.repoUrl ?? ''}
                        onBlur={async (e) => {
                          if (e.target.value !== (project.repoUrl ?? '')) {
                            const res = await apiUpdateProject(project.id, {
                              repoUrl: e.target.value,
                            });
                            onWorkspaceUpdate(res.workspace);
                          }
                        }}
                        placeholder="GitHub repository URL"
                        className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-indigo-600 focus:outline-none"
                      />
                      {project.repoUrl && (
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-slate-500 hover:text-slate-900 shrink-0"
                          aria-label="Open repository"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        defaultValue={project.demoUrl ?? ''}
                        onBlur={async (e) => {
                          if (e.target.value !== (project.demoUrl ?? '')) {
                            const res = await apiUpdateProject(project.id, {
                              demoUrl: e.target.value,
                            });
                            onWorkspaceUpdate(res.workspace);
                          }
                        }}
                        placeholder="Live deployment URL"
                        className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-indigo-600 focus:outline-none"
                      />
                      {project.demoUrl && (
                        <a
                          href={project.demoUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-slate-500 hover:text-slate-900 shrink-0"
                          aria-label="Open live demo"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* AI Review Feedback */}
                  {project.aiReview && (
                    <div className="rounded-lg border border-indigo-200 bg-slate-50 p-4 space-y-3 text-xs">
                      <div className="font-semibold text-indigo-900">
                        AI Engineering Review
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <div className="font-medium text-[#16A34A] mb-1">
                            Strengths
                          </div>
                          <ul className="space-y-1 text-slate-700">
                            {project.aiReview.strengths.map((s, i) => (
                              <li key={i}>• {s}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <div className="font-medium text-[#D97706] mb-1">
                            Architecture Gaps
                          </div>
                          <ul className="space-y-1 text-slate-700">
                            {project.aiReview.architectureGaps.map((g, i) => (
                              <li key={i}>• {g}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                      <div>
                        <div className="font-medium text-slate-700 mb-1">
                          Recommended Next Improvements
                        </div>
                        <ul className="space-y-1 text-slate-600">
                          {project.aiReview.nextImprovements.map((imp, i) => (
                            <li key={i}>0{i + 1}. {imp}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
