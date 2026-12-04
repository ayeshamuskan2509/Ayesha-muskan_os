import React, { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Plus,
  Sparkles,
} from 'lucide-react';
import type {
  AssessmentCategory,
  AssessmentQuestion,
  AssessmentRecord,
  CareerOSWorkspace,
  SkillCategory,
  SkillNode,
  SkillPriority,
} from '../types/career';
import {
  apiAddSkill,
  apiGenerateAssessment,
  apiSubmitAssessment,
  apiUpdateSkill,
} from '../lib/api';
import { SkillGapBarChart } from './Charts';

interface AssessmentViewProps {
  targetRole: string;
  skills: SkillNode[];
  assessments: AssessmentRecord[];
  onWorkspaceUpdate: (ws: CareerOSWorkspace) => void;
}

const CATEGORIES: AssessmentCategory[] = [
  'Technical',
  'Aptitude',
  'Communication',
  'Domain',
];

export const AssessmentView: React.FC<AssessmentViewProps> = ({
  targetRole,
  skills,
  assessments,
  onWorkspaceUpdate,
}) => {
  const [category, setCategory] = useState<AssessmentCategory>('Technical');
  const [topic, setTopic] = useState(skills[2]?.name || 'DSA & Complexity');
  const [activeQuestions, setActiveQuestions] = useState<AssessmentQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [generating, setGenerating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [lastResult, setLastResult] = useState<{
    score: number;
    maxScore: number;
    percentage: number;
    feedback: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [showAddSkill, setShowAddSkill] = useState(false);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState<SkillCategory>('Applied');
  const [newSkillPriority, setNewSkillPriority] = useState<SkillPriority>('High');
  const [newSkillTarget, setNewSkillTarget] = useState(80);

  const handleStartAssessment = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    setLastResult(null);
    setAnswers({});
    try {
      const res = await apiGenerateAssessment({
        category,
        topic: topic.trim() || targetRole,
        questionCount: 5,
      });
      setActiveQuestions(res.questions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create assessment.');
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmitAssessment = async () => {
    if (activeQuestions.length === 0) return;
    setSubmitting(true);
    setError(null);
    try {
      const answerList = activeQuestions.map((_, i) => answers[i] ?? -1);
      const res = await apiSubmitAssessment({
        category,
        topic,
        questions: activeQuestions,
        answers: answerList,
      });
      setLastResult({
        score: res.score,
        maxScore: res.maxScore,
        percentage: res.percentage,
        feedback: res.feedback,
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit assessment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSkillName.trim()) return;
    try {
      const res = await apiAddSkill({
        name: newSkillName.trim(),
        category: newSkillCategory,
        priority: newSkillPriority,
        hoursEstimate: 14,
        targetLevel: newSkillTarget,
        whyItMatters: `Required for ${targetRole} readiness.`,
      });
      onWorkspaceUpdate(res.workspace);
      setNewSkillName('');
      setShowAddSkill(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add skill.');
    }
  };

  const allAnswered =
    activeQuestions.length > 0 &&
    activeQuestions.every((_, idx) => answers[idx] !== undefined);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-indigo-700">
            Skill Assessment &amp; Gap Analyzer
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
            Benchmark real proficiency across technical, aptitude, and communication skills
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Proficiency bars update only from verified assessments you complete here—untested skills stay clearly marked as unassessed.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddSkill((p) => !p)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          Add Skill to Track
        </button>
      </div>

      {showAddSkill && (
        <form
          onSubmit={handleAddSkill}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="text-sm font-semibold text-slate-900">
            Add Skill to Gap Matrix
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <input
              type="text"
              required
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              placeholder="e.g., Docker & CI/CD"
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
            />
            <select
              value={newSkillCategory}
              onChange={(e) => setNewSkillCategory(e.target.value as SkillCategory)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
            >
              <option value="Core">Core</option>
              <option value="Applied">Applied</option>
              <option value="Tooling">Tooling</option>
              <option value="Communication">Communication</option>
            </select>
            <select
              value={newSkillPriority}
              onChange={(e) => setNewSkillPriority(e.target.value as SkillPriority)}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-indigo-600 focus:outline-none"
            >
              <option value="High">High Priority</option>
              <option value="Medium">Medium Priority</option>
              <option value="Low">Low Priority</option>
            </select>
            <input
              type="number"
              min={40}
              max={100}
              value={newSkillTarget}
              onChange={(e) => setNewSkillTarget(Number(e.target.value))}
              className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono tabular-nums focus:border-indigo-600 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddSkill(false)}
              className="rounded-lg px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              Save Skill
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
        {/* Left: Visual Skill Gap Analyzer */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Skill Gap Matrix ({targetRole})
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Vertical line marks target proficiency required for your role
              </p>
            </div>
            <SkillGapBarChart skills={skills} />
          </div>

          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-3.5 text-xs font-semibold text-slate-900">
              Tracked Skills &amp; Priorities
            </div>
            <div className="divide-y divide-slate-100">
              {skills.map((sk) => (
                <div
                  key={sk.id}
                  className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-medium text-slate-900">{sk.name}</div>
                    <div className="text-[11px] text-slate-500">
                      {sk.category} · {sk.priority} priority
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setCategory('Technical');
                        setTopic(sk.name);
                      }}
                      className="text-[11px] font-medium text-[#4338CA] hover:underline"
                    >
                      Test
                    </button>
                    <select
                      value={sk.priority}
                      onChange={async (e) => {
                        const res = await apiUpdateSkill(sk.id, {
                          priority: e.target.value as SkillPriority,
                        });
                        onWorkspaceUpdate(res.workspace);
                      }}
                      aria-label={`Priority for ${sk.name}`}
                      className="rounded border border-slate-200 px-1.5 py-1 text-[11px] text-slate-700"
                    >
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Assessment Runner & History */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <form onSubmit={handleStartAssessment} className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  Interactive Assessment Engine
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      setCategory(cat);
                      if (cat === 'Aptitude') setTopic('Quantitative & Logical Reasoning');
                      else if (cat === 'Communication')
                        setTopic('Technical Writing & Stakeholder Clarity');
                      else if (cat === 'Domain') setTopic(targetRole);
                    }}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      category === cat
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Assessment topic (e.g., PostgreSQL & Indexing, Probability, System Design)"
                  className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm focus:border-indigo-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={generating}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {generating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Generating Test...
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-3.5 w-3.5" />
                      Start 5-Question Assessment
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

            {activeQuestions.length === 0 ? (
              <div className="py-10 text-center space-y-2 border-t border-slate-100">
                <ClipboardCheck className="mx-auto h-8 w-8 text-slate-300" />
                <div className="text-sm font-medium text-slate-800">
                  Choose an assessment category and topic above
                </div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Completed scores are persisted to your database and directly update your Technical, Aptitude, Communication, or Domain readiness dimensions.
                </p>
              </div>
            ) : (
              <div className="space-y-6 border-t border-slate-100 pt-5">
                {activeQuestions.map((q, qIdx) => {
                  const chosen = answers[qIdx];
                  const showSolution = lastResult !== null;
                  return (
                    <div key={q.id || qIdx} className="space-y-2.5">
                      <div className="text-xs font-semibold text-slate-900">
                        {qIdx + 1}. {q.question}{' '}
                        <span className="font-normal text-slate-400">
                          · {q.skillTag}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {q.options.map((opt, oIdx) => {
                          const isSelected = chosen === oIdx;
                          const isCorrect = q.correctIndex === oIdx;
                          let cls =
                            'border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
                          if (showSolution) {
                            if (isCorrect) {
                              cls = 'border-emerald-300 bg-emerald-50 text-emerald-900';
                            } else if (isSelected) {
                              cls = 'border-red-300 bg-red-50 text-red-900';
                            } else {
                              cls = 'border-slate-200 bg-slate-50 text-slate-400';
                            }
                          } else if (isSelected) {
                            cls =
                              'border-indigo-600 bg-[#EEF2FF] text-indigo-950 font-medium';
                          }
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={showSolution}
                              onClick={() =>
                                setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                              }
                              className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${cls}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {showSolution && (
                        <p className="text-xs text-slate-600 flex items-start gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-500" />
                          <span>{q.explanation}</span>
                        </p>
                      )}
                    </div>
                  );
                })}

                {!lastResult ? (
                  <div className="flex justify-end border-t border-slate-100 pt-4">
                    <button
                      type="button"
                      disabled={!allAnswered || submitting}
                      onClick={handleSubmitAssessment}
                      className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          Grading &amp; Saving...
                        </>
                      ) : (
                        'Submit & Record Score'
                      )}
                    </button>
                  </div>
                ) : (
                  <div className="rounded-lg border border-indigo-200 bg-[#EEF2FF]/60 p-4 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-indigo-900">
                        Assessment Recorded
                      </span>
                      <span className="font-mono text-sm font-semibold text-indigo-900 tabular-nums">
                        {lastResult.score} / {lastResult.maxScore} ({lastResult.percentage}%)
                      </span>
                    </div>
                    <p className="text-xs text-slate-700">{lastResult.feedback}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Past Recorded Assessments */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 px-5 py-3.5 text-xs font-semibold text-slate-900">
              Recorded Assessment History
            </div>
            {assessments.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No assessments completed yet. Take your first baseline check above.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {assessments.map((a) => (
                  <div
                    key={a.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs"
                  >
                    <div>
                      <div className="font-medium text-slate-900">
                        {a.category} · {a.topic}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {a.feedback}
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="font-semibold text-slate-900">
                        {a.percentage}%
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {a.score}/{a.maxScore}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
