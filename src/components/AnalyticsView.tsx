import React from 'react';
import { Award, CheckCircle2, Flame, Lock, Target, TrendingUp } from 'lucide-react';
import type { CareerOSWorkspace, ModuleId } from '../types/career';
import { ReadinessDimensionBars, ScoreTrendChart } from './Charts';

interface AnalyticsViewProps {
  workspace: CareerOSWorkspace;
  onNavigate: (module: ModuleId) => void;
}

const BADGE_CATALOG = [
  {
    key: 'first_assessment',
    title: 'Diagnostic Baseline',
    description: 'Completed your first grounded skill or aptitude assessment.',
  },
  {
    key: 'project_shipped',
    title: 'Production Shipper',
    description: 'Moved an engineering project to Shipped status in Project Lab.',
  },
  {
    key: 'roadmap_momentum',
    title: 'Roadmap Momentum',
    description: 'Completed 3 or more tasks in your personalized career roadmap.',
  },
  {
    key: 'interview_ready',
    title: 'Panel Tested',
    description: 'Completed at least 1 scored AI Mock Interview in Placement Prep.',
  },
  {
    key: 'readiness_60',
    title: 'Placement Contender',
    description: 'Reached a verified Career Readiness Score of 60 or higher.',
  },
];

function computeLevel(xp: number) {
  const level = Math.floor(xp / 250) + 1;
  const xpIntoLevel = xp % 250;
  const progressPct = Math.round((xpIntoLevel / 250) * 100);
  const title =
    level >= 6
      ? 'Placement Ready Engineer'
      : level >= 4
      ? 'Portfolio Builder'
      : level >= 2
      ? 'Focused Practitioner'
      : 'Explorer';
  return { level, xpIntoLevel, nextThreshold: 250, progressPct, title };
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  workspace,
  onNavigate,
}) => {
  const {
    readiness,
    scoreHistory,
    achievements,
    activities,
    aiUsage,
    streakDays,
    totalXp,
    weeklyTasksCompleted,
    weeklyGoalTarget,
  } = workspace;

  const levelInfo = computeLevel(totalXp);
  const unlockedMap = new Map(achievements.map((a) => [a.badgeKey, a]));
  const weeklyPct = Math.min(
    100,
    Math.round((weeklyTasksCompleted / Math.max(1, weeklyGoalTarget)) * 100)
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-indigo-700">
            Progress &amp; Analytics · Explainable Career Telemetry
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Measurable growth grounded in real milestones
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Every metric below reflects recorded assessments, shipped projects, roadmap completions, and interview evaluations—never arbitrary scores.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums shrink-0">
          <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 flex items-center gap-2">
            <Flame className="h-4 w-4 text-amber-600" />
            <span className="font-mono font-semibold text-slate-900">
              {streakDays}d
            </span>
            <span className="text-slate-500">streak</span>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 flex items-center gap-2">
            <Target className="h-4 w-4 text-indigo-600" />
            <span className="font-mono font-semibold text-slate-900">
              Level {levelInfo.level}
            </span>
            <span className="text-slate-500">· {levelInfo.title}</span>
          </div>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Overall Readiness</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {readiness.overallScore}
            </span>
            <span className="font-mono text-xs text-slate-400">/ 100</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {readiness.assessedDimensionsCount}/{readiness.totalDimensionsCount}{' '}
            dimensions assessed
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Experience Points</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {totalXp}
            </span>
            <span className="font-mono text-xs text-slate-400">XP</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-[#4338CA]"
              style={{ width: `${levelInfo.progressPct}%` }}
            />
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {levelInfo.xpIntoLevel}/{levelInfo.nextThreshold} XP to Level{' '}
            {levelInfo.level + 1}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Weekly Task Goal</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {weeklyPct}%
          </div>
          <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {weeklyTasksCompleted} of {weeklyGoalTarget} weekly tasks done
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-xs text-slate-500">Badges Unlocked</div>
          <div className="mt-1.5 flex items-baseline gap-1.5">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {achievements.length}
            </span>
            <span className="font-mono text-xs text-slate-400">
              / {BADGE_CATALOG.length}
            </span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Milestone-verified achievements
          </div>
        </div>
      </div>

      {/* Readiness Breakdown & Score Trend */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              7-Dimension Readiness Breakdown
            </h2>
            <p className="text-xs text-slate-500">
              Dimensions without recorded evidence remain marked as &ldquo;Not yet assessed&rdquo;
            </p>
          </div>
          <ReadinessDimensionBars dimensions={readiness.dimensions} />
        </section>

        <section className="lg:col-span-6 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-indigo-600" />
                  Readiness Trend Over Time
                </h2>
                <p className="text-xs text-slate-500">
                  Snapshots recorded after assessments, shipped projects, and audits
                </p>
              </div>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {scoreHistory.length} snapshots
              </span>
            </div>
            <ScoreTrendChart history={scoreHistory} />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              Diagnostic Insights &amp; Next Actions
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
              <div className="space-y-1.5">
                <div className="font-semibold text-[#16A34A]">
                  Verified Strengths
                </div>
                {readiness.strengths.length > 0 ? (
                  <ul className="space-y-1 text-slate-700">
                    {readiness.strengths.map((s, i) => (
                      <li key={i}>• {s}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-400">
                    Complete assessments or ship a project to establish verified strengths.
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <div className="font-semibold text-[#D97706]">
                  Priority Gaps
                </div>
                {readiness.weaknesses.length > 0 ? (
                  <ul className="space-y-1 text-slate-700">
                    {readiness.weaknesses.map((w, i) => (
                      <li key={i}>• {w}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-400">No major weaknesses flagged.</p>
                )}
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3 space-y-2">
              <div className="text-xs font-semibold text-slate-900">
                Recommended Immediate Actions
              </div>
              <ul className="space-y-1 text-xs text-slate-600">
                {readiness.recommendedActions.map((act, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono text-indigo-600">{i + 1}.</span>
                    <span>{act}</span>
                  </li>
                ))}
              </ul>
              <div className="pt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('assessment')}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                >
                  Take Skill Assessment
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('placement')}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50"
                >
                  Run Mock Interview
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Achievement Badges */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <Award className="h-4 w-4 text-indigo-600" />
              Achievement Milestones
            </h2>
            <p className="text-xs text-slate-500">
              Automatically unlocked as you complete verified milestones across CareerOS
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BADGE_CATALOG.map((badge) => {
            const unlocked = unlockedMap.get(badge.key);
            return (
              <div
                key={badge.key}
                className={`rounded-lg border p-4 space-y-1.5 ${
                  unlocked
                    ? 'border-indigo-200 bg-[#EEF2FF]/40'
                    : 'border-slate-200 bg-slate-50/50 opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    {badge.title}
                  </span>
                  {unlocked ? (
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {badge.description}
                </p>
                <div className="text-[11px] font-mono text-slate-500">
                  {unlocked
                    ? `Unlocked ${unlocked.unlockedAt.slice(0, 10)}`
                    : 'Locked'}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Activity Feed & AI Usage Summary */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">
              Activity History
            </h2>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {activities.length} entries
            </span>
          </div>
          {activities.length === 0 ? (
            <p className="text-xs text-slate-500">
              No career activity logged yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {activities.slice(0, 12).map((act) => (
                <div
                  key={act.id}
                  className="py-2.5 flex items-start justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-medium text-slate-900">
                      {act.action}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {act.module} · {act.detail}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-[11px] text-indigo-700 tabular-nums">
                      +{act.xpEarned} XP
                    </div>
                    <div className="font-mono text-[10px] text-slate-400">
                      {act.createdAt.slice(0, 10)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                AI Mentor &amp; Service Usage
              </h2>
              <p className="text-xs text-slate-500">
                Server-side Gemini call latency and token accounting for your account
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Total Calls</div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {aiUsage.totalCalls}
              </div>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Total Tokens</div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {aiUsage.totalTokens}
              </div>
            </div>
            <div className="rounded-lg border border-slate-100 bg-slate-50 p-3">
              <div className="text-[11px] text-slate-500">Avg Latency</div>
              <div className="mt-1 font-mono text-base font-semibold text-slate-900 tabular-nums">
                {aiUsage.avgLatencyMs} ms
              </div>
            </div>
          </div>

          {aiUsage.recentLogs.length === 0 ? (
            <p className="text-xs text-slate-500">
              Run any AI workflow (Discover, Roadmap, Assessment, Resume Audit, or Career Mentor) to inspect latency and token metrics here.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-[11px] text-slate-500">
                  <tr>
                    <th className="py-2 pr-3 font-medium">Service</th>
                    <th className="py-2 pr-3 font-medium">Tokens</th>
                    <th className="py-2 pr-3 font-medium">Latency</th>
                    <th className="py-2 font-medium">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {aiUsage.recentLogs.slice(0, 6).map((log) => (
                    <tr key={log.id}>
                      <td className="py-2 pr-3 font-medium text-slate-800">
                        {log.serviceName}
                      </td>
                      <td className="py-2 pr-3 font-mono text-slate-600">
                        {log.totalTokens}
                      </td>
                      <td className="py-2 pr-3 font-mono text-slate-600">
                        {log.latencyMs}ms
                      </td>
                      <td className="py-2">
                        <span
                          className={
                            log.success
                              ? 'text-[#16A34A] font-medium'
                              : 'text-red-600 font-medium'
                          }
                        >
                          {log.success ? 'OK' : 'Error'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
