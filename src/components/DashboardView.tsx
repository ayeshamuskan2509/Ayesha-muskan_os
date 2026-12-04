import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Calendar,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  Flame,
  FolderGit2,
  Info,
  Loader2,
  Map,
  Sparkles,
  Target,
} from 'lucide-react';
import type {
  CareerOSWorkspace,
  ModuleId,
  NextBestMove,
} from '../types/career';
import { apiNextBestMove, apiUpdateRoadmapTask } from '../lib/api';
import { ReadinessDimensionBars } from './Charts';

interface DashboardViewProps {
  workspace: CareerOSWorkspace;
  geminiConfigured: boolean;
  onNavigate: (module: ModuleId) => void;
  onWorkspaceUpdate: (ws: CareerOSWorkspace, toast?: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  workspace,
  geminiConfigured,
  onNavigate,
  onWorkspaceUpdate,
}) => {
  const [nextMove, setNextMove] = useState<NextBestMove | null>(null);
  const [loadingMove, setLoadingMove] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);
  const [togglingTaskId, setTogglingTaskId] = useState<string | null>(null);
  const [taskError, setTaskError] = useState<string | null>(null);

  const {
    profile,
    readiness,
    skills,
    roadmapTasks,
    projects,
    opportunities,
    jobs,
    activities,
  } = workspace;

  const todayFormatted = new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  const masteredSkills = skills.filter((s) => s.status === 'mastered');
  const improvementSkills = skills.filter((s) => s.status !== 'mastered');
  const completedTasks = roadmapTasks.filter((t) => t.completed).length;
  const roadmapPct =
    roadmapTasks.length > 0
      ? Math.round((completedTasks / roadmapTasks.length) * 100)
      : 0;
  const shippedProjects = projects.filter((p) => p.status === 'shipped').length;
  const weeklyPct = Math.min(
    100,
    Math.round(
      (workspace.weeklyTasksCompleted / Math.max(1, workspace.weeklyGoalTarget)) *
        100
    )
  );

  const priorityTasks = roadmapTasks.slice(0, 5);

  const upcomingDeadlines = [
    ...roadmapTasks
      .filter((t) => !t.completed)
      .slice(0, 3)
      .map((t) => ({
        id: t.id,
        title: t.title,
        meta: `${t.weekLabel} · Roadmap`,
        due: t.dueDate,
        module: 'roadmap' as ModuleId,
      })),
    ...opportunities
      .filter((o) => o.saved)
      .slice(0, 2)
      .map((o) => ({
        id: o.id,
        title: o.title,
        meta: `${o.type} · ${o.organizer}`,
        due: o.deadline,
        module: 'opportunities' as ModuleId,
      })),
  ].slice(0, 4);

  const handleTogglePriorityTask = async (taskId: string, completed: boolean) => {
    setTogglingTaskId(taskId);
    setTaskError(null);
    try {
      const res = await apiUpdateRoadmapTask(taskId, { completed: !completed });
      onWorkspaceUpdate(
        res.workspace,
        !completed ? 'Task marked complete' : 'Task reopened'
      );
    } catch (err) {
      setTaskError(
        err instanceof Error ? err.message : 'Could not update task status.'
      );
    } finally {
      setTogglingTaskId(null);
    }
  };

  const handleAnalyzeNextMove = async () => {
    setLoadingMove(true);
    setMoveError(null);
    try {
      const res = await apiNextBestMove();
      setNextMove(res.nextMove);
    } catch (err) {
      setMoveError(
        err instanceof Error ? err.message : 'Unable to generate next career move.'
      );
    } finally {
      setLoadingMove(false);
    }
  };

  const activeFocusTask = roadmapTasks.find((t) => !t.completed);

  return (
    <div className="space-y-8">
      {/* Welcome & Today's Focus */}
      <section className="flex flex-col gap-5 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-indigo-700">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              {todayFormatted}
            </span>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <span>
              {profile.branch} · {profile.year}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Welcome back, {profile.name}
          </h1>
          <p className="text-sm text-slate-600">
            Today&apos;s focus:{' '}
            <span className="font-medium text-slate-900">
              {activeFocusTask
                ? `${activeFocusTask.title} (${profile.targetRole})`
                : profile.targetRole}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 shrink-0 tabular-nums">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2">
            <Flame className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
            <span className="font-mono font-semibold text-slate-900">
              {workspace.streakDays}d
            </span>
            <span>streak</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2">
            <Target className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
            <span className="font-mono font-semibold text-slate-900">
              {workspace.totalXp} XP
            </span>
          </div>
        </div>
      </section>

      {/* Graceful Gemini Optional Notice */}
      {!geminiConfigured && (
        <div
          role="status"
          className="rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-amber-900"
        >
          <div className="flex items-start gap-2.5">
            <Info className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Gemini AI is not configured on this server (<code className="font-mono">GEMINI_API_KEY</code> is unset). Manual roadmaps, skill tracking, project builds, portfolio export, and analytics remain fully functional.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="text-xs font-semibold underline underline-offset-2 whitespace-nowrap shrink-0 text-left sm:text-right"
          >
            Check System Status
          </button>
        </div>
      )}

      {/* Quick Actions */}
      <section aria-label="Quick actions" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigate('assessment')}
          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-xs font-medium text-slate-900 hover:border-indigo-300 hover:bg-slate-50"
        >
          <span className="inline-flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-indigo-600 shrink-0" aria-hidden="true" />
            <span>Run Skill Check</span>
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('roadmap')}
          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-xs font-medium text-slate-900 hover:border-indigo-300 hover:bg-slate-50"
        >
          <span className="inline-flex items-center gap-2">
            <Map className="h-4 w-4 text-indigo-600 shrink-0" aria-hidden="true" />
            <span>Update Roadmap</span>
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('build')}
          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-xs font-medium text-slate-900 hover:border-indigo-300 hover:bg-slate-50"
        >
          <span className="inline-flex items-center gap-2">
            <FolderGit2 className="h-4 w-4 text-indigo-600 shrink-0" aria-hidden="true" />
            <span>Log Project Build</span>
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('mentor')}
          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-xs font-medium text-slate-900 hover:border-indigo-300 hover:bg-slate-50"
        >
          <span className="inline-flex items-center gap-2">
            <Bot className="h-4 w-4 text-indigo-600 shrink-0" aria-hidden="true" />
            <span>Open AI Mentor</span>
          </span>
          <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" aria-hidden="true" />
        </button>
      </section>

      {/* Progress KPI Cards */}
      <section aria-label="Progress metrics" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Career Readiness Score</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {readiness.overallScore}
            </span>
            <span className="text-xs text-slate-400 font-mono">/ 100</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {readiness.assessedDimensionsCount} of {readiness.totalDimensionsCount} dimensions assessed
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Weekly Learning Goal</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {weeklyPct}%
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {workspace.weeklyTasksCompleted} / {workspace.weeklyGoalTarget} tasks completed
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Active Roadmap</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {roadmapPct}%
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {workspace.roadmapPlan.horizon} · {workspace.roadmapPlan.status}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Project Completion</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {shippedProjects} / {projects.length}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {masteredSkills.length} mastered · {improvementSkills.length} to strengthen
          </div>
        </div>
      </section>

      {/* Your Next Best Career Move (Gemini Powered with graceful fallback) */}
      <section className="rounded-xl border border-indigo-200 bg-[#EEF2FF]/60 p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-semibold text-indigo-700">
              Priority Recommendation
            </div>
            <h2 className="mt-0.5 text-lg font-semibold text-slate-900">
              Your Next Best Career Move
            </h2>
          </div>
          <button
            type="button"
            onClick={handleAnalyzeNextMove}
            disabled={loadingMove || !geminiConfigured}
            title={
              geminiConfigured
                ? 'Analyze live profile with Gemini'
                : 'Configure GEMINI_API_KEY to enable AI prioritization'
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loadingMove ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>Analyzing Profile...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {!geminiConfigured
                    ? 'AI Unavailable (Key Missing)'
                    : nextMove
                    ? 'Refresh Recommendation'
                    : 'Analyze My Next Best Move'}
                </span>
              </>
            )}
          </button>
        </div>

        {moveError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
          >
            {moveError}
          </div>
        )}

        {nextMove ? (
          <div className="flex flex-col gap-4 rounded-lg border border-indigo-100 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1 max-w-2xl">
              <div className="text-xs text-slate-500 tabular-nums">
                Estimated focus: {nextMove.estimatedMinutes} mins
              </div>
              <div className="text-base font-semibold text-slate-900">
                {nextMove.headline}
              </div>
              <p className="text-xs leading-relaxed text-slate-600">
                {nextMove.rationale}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate(nextMove.targetModule)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <span>{nextMove.actionLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="rounded-lg border border-indigo-100 bg-white p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-slate-900">
                {readiness.recommendedActions[0] ??
                  'Complete your next roadmap milestone or skill assessment.'}
              </div>
              <p className="text-xs text-slate-600">
                {geminiConfigured
                  ? 'Click "Analyze My Next Best Move" to have Gemini evaluate your live assessments, projects, and roadmap gaps.'
                  : 'Derived automatically from your current readiness dimensions and unassessed categories.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('assessment')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <span>Open Skill Assessment</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* Main Grid: Tasks & Readiness on Left, Deadlines, Skills & Activity on Right */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <div className="lg:col-span-6 space-y-6">
          {/* Interactive Tasks & Priorities */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Tasks &amp; Priorities
                </h2>
                <p className="text-xs text-slate-500">
                  Toggle roadmap deliverables directly to persist progress
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="text-xs font-medium text-[#4338CA] hover:underline whitespace-nowrap shrink-0"
              >
                Full Roadmap
              </button>
            </div>

            {taskError && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {taskError}
              </div>
            )}

            {priorityTasks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center space-y-2.5">
                <p className="text-xs text-slate-600">
                  No roadmap tasks have been added yet.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('roadmap')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#3730A3]"
                >
                  Create First Roadmap Task
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {priorityTasks.map((task) => {
                  const isBusy = togglingTaskId === task.id;
                  return (
                    <li key={task.id} className="py-2.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleTogglePriorityTask(task.id, task.completed)}
                        aria-pressed={task.completed}
                        className="w-full flex items-start justify-between gap-3 text-left rounded-lg px-2 py-1.5 hover:bg-slate-50 disabled:opacity-60"
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          {isBusy ? (
                            <Loader2 className="h-4 w-4 animate-spin text-indigo-600 shrink-0 mt-0.5" aria-hidden="true" />
                          ) : task.completed ? (
                            <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" aria-hidden="true" />
                          ) : (
                            <Circle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" aria-hidden="true" />
                          )}
                          <div className="min-w-0">
                            <div
                              className={`text-xs font-medium ${
                                task.completed
                                  ? 'line-through text-slate-400'
                                  : 'text-slate-900'
                              }`}
                            >
                              {task.title}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {task.phase} · {task.weekLabel}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                          {task.dueDate}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Readiness Dimensions */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Readiness Dimensions
                </h2>
                <p className="text-xs text-slate-500">
                  Scores derived strictly from recorded assessments and activity
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('analytics')}
                className="text-xs font-medium text-[#4338CA] hover:underline whitespace-nowrap shrink-0"
              >
                Full Analytics
              </button>
            </div>

            <ReadinessDimensionBars dimensions={readiness.dimensions} />
          </section>
        </div>

        {/* Right: Skills, Upcoming Items & Recent Activity */}
        <div className="lg:col-span-6 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Skill Snapshot
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('assessment')}
                className="text-xs font-medium text-[#4338CA] hover:underline"
              >
                Assess Skills
              </button>
            </div>
            {skills.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-5 text-center space-y-2">
                <p className="text-xs text-slate-600">
                  No skills tracked yet. Add skills or run Career Discovery to populate your skill matrix.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('discover')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#3730A3]"
                >
                  Open Career Discovery
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                <div>
                  <div className="font-medium text-[#16A34A] mb-1.5">
                    Mastered ({masteredSkills.length})
                  </div>
                  <ul className="space-y-1 text-slate-700">
                    {masteredSkills.length > 0 ? (
                      masteredSkills.slice(0, 4).map((s) => (
                        <li key={s.id} className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A] shrink-0" aria-hidden="true" />
                          <span>{s.name}</span>
                        </li>
                      ))
                    ) : (
                      <li className="text-slate-400">No mastered skills recorded yet</li>
                    )}
                  </ul>
                </div>
                <div>
                  <div className="font-medium text-[#D97706] mb-1.5">
                    Requiring Improvement ({improvementSkills.length})
                  </div>
                  <ul className="space-y-1 text-slate-700">
                    {improvementSkills.length > 0 ? (
                      improvementSkills.slice(0, 4).map((s) => (
                        <li key={s.id}>
                          • {s.name}{' '}
                          <span className="text-slate-400">({s.priority})</span>
                        </li>
                      ))
                    ) : (
                      <li className="text-slate-400">All tracked skills mastered</li>
                    )}
                  </ul>
                </div>
              </div>
            )}
          </section>

          {/* Upcoming Items */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Upcoming Items
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('opportunities')}
                className="text-xs font-medium text-[#4338CA] hover:underline"
              >
                Opportunities
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {upcomingDeadlines.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-5 text-center space-y-2">
                  <p className="text-xs text-slate-600">
                    No upcoming deadlines or saved events right now.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('opportunities')}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                  >
                    Browse Opportunities
                  </button>
                </div>
              ) : (
                upcomingDeadlines.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onNavigate(d.module)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 rounded-md px-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-slate-900 truncate">
                        {d.title}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {d.meta}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-slate-600 tabular-nums shrink-0">
                      {d.due}
                    </span>
                  </button>
                ))
              )}
            </div>
          </section>

          {/* Recent Activity & Notes */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Recent Career Activity
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {jobs.length} applications · {opportunities.filter((o) => o.saved).length} saved
              </span>
            </div>
            {activities.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/60 p-5 text-center text-xs text-slate-500">
                Completed tasks, assessments, project updates, and resume audits will appear here automatically.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {activities.slice(0, 5).map((act) => (
                  <div
                    key={act.id}
                    className="py-2.5 flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <div className="font-medium text-slate-800">
                        {act.action}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {act.module} · {act.detail}
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-indigo-700 tabular-nums shrink-0">
                      +{act.xpEarned} XP
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
