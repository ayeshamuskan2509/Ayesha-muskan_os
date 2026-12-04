import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Flame,
  Loader2,
  Sparkles,
  Target,
} from 'lucide-react';
import type {
  CareerOSWorkspace,
  ModuleId,
  NextBestMove,
} from '../types/career';
import { apiNextBestMove } from '../lib/api';
import { ReadinessDimensionBars } from './Charts';

interface DashboardViewProps {
  workspace: CareerOSWorkspace;
  onNavigate: (module: ModuleId) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  workspace,
  onNavigate,
}) => {
  const [nextMove, setNextMove] = useState<NextBestMove | null>(null);
  const [loadingMove, setLoadingMove] = useState(false);
  const [moveError, setMoveError] = useState<string | null>(null);

  const { profile, readiness, skills, roadmapTasks, projects, opportunities, jobs, activities } =
    workspace;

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
    Math.round((workspace.weeklyTasksCompleted / Math.max(1, workspace.weeklyGoalTarget)) * 100)
  );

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

  return (
    <div className="space-y-8">
      {/* Welcome & Top Context */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-indigo-700">
            CareerOS Dashboard · {profile.branch} · {profile.year}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Welcome back, {profile.name}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Current goal: <span className="font-medium text-slate-900">{profile.targetRole}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 shrink-0 tabular-nums">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2">
            <Flame className="h-3.5 w-3.5 text-amber-600" />
            <span className="font-mono font-semibold text-slate-900">
              {workspace.streakDays}d
            </span>
            <span>active streak</span>
          </div>
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2">
            <Target className="h-3.5 w-3.5 text-indigo-600" />
            <span className="font-mono font-semibold text-slate-900">
              {workspace.totalXp} XP
            </span>
          </div>
        </div>
      </div>

      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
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
      </div>

      {/* Your Next Best Career Move (Gemini Powered) */}
      <section className="rounded-xl border border-indigo-200 bg-[#EEF2FF]/60 p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="text-xs font-semibold text-indigo-700">
              AI Priority Recommendation
            </div>
            <h2 className="mt-0.5 text-lg font-semibold text-slate-900">
              Your Next Best Career Move
            </h2>
          </div>
          <button
            type="button"
            onClick={handleAnalyzeNextMove}
            disabled={loadingMove}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {loadingMove ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Analyzing Profile...
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                {nextMove ? 'Refresh Recommendation' : 'Analyze My Next Best Move'}
              </>
            )}
          </button>
        </div>

        {moveError && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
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
              {nextMove.actionLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="rounded-lg border border-indigo-100 bg-white p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-slate-900">
                {readiness.recommendedActions[0]}
              </div>
              <p className="text-xs text-slate-600">
                Click &ldquo;Analyze My Next Best Move&rdquo; to have Gemini evaluate your live assessments, projects, and roadmap gaps for today&apos;s highest-leverage action.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('assessment')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Open Skill Assessment
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* Main Grid: Readiness Breakdown + Roadmap / Skills / Deadlines */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left: Readiness Dimensions */}
        <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Readiness Dimensions
              </h2>
              <p className="text-xs text-slate-500">
                Scores are derived strictly from recorded assessments and verified activity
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
        </div>

        {/* Right: Deadlines, Skills & Recent Activity */}
        <div className="lg:col-span-6 space-y-6">
          {/* Skills Mastered vs Needs Improvement */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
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
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div>
                <div className="font-medium text-[#16A34A] mb-1.5">
                  Mastered ({masteredSkills.length})
                </div>
                <ul className="space-y-1 text-slate-700">
                  {masteredSkills.length > 0 ? (
                    masteredSkills.slice(0, 4).map((s) => (
                      <li key={s.id} className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A] shrink-0" />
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
                  {improvementSkills.slice(0, 4).map((s) => (
                    <li key={s.id}>
                      • {s.name}{' '}
                      <span className="text-slate-400">({s.priority})</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Upcoming Deadlines */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Upcoming Deadlines
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="text-xs font-medium text-[#4338CA] hover:underline"
              >
                Open Roadmap
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {upcomingDeadlines.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No upcoming deadlines recorded.
                </p>
              ) : (
                upcomingDeadlines.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => onNavigate(d.module)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 rounded-md px-1"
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
          </div>

          {/* Opportunities & Applications + Recent Activity */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Recent Career Activity
              </h2>
              <span className="text-xs text-slate-500 tabular-nums">
                {jobs.length} tracked applications · {opportunities.filter((o) => o.saved).length} saved events
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {activities.slice(0, 4).map((act) => (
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
          </div>
        </div>
      </div>
    </div>
  );
};
