import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  MessageSquareText,
  Send,
  Sparkles,
} from 'lucide-react';
import type {
  AssessmentQuestion,
  CareerOSWorkspace,
} from '../types/career';
import {
  apiEvaluatePlacementAnswer,
  apiGenerateAssessment,
  apiGeneratePlacementQuestion,
  apiSubmitAssessment,
} from '../lib/api';
import { ReadinessDimensionBars } from './Charts';

interface PlacementViewProps {
  workspace: CareerOSWorkspace;
  onWorkspaceUpdate: (ws: CareerOSWorkspace) => void;
}

const TECH_TOPICS = [
  'Data Structures & Algorithms',
  'DBMS & SQL Indexing',
  'Operating Systems & Concurrency',
  'Computer Networks & HTTP',
  'Object-Oriented Programming',
  'Domain Architecture',
];

const APTITUDE_TOPICS = [
  'Quantitative Aptitude',
  'Logical Reasoning',
  'Verbal Ability',
];

export const PlacementView: React.FC<PlacementViewProps> = ({
  workspace,
  onWorkspaceUpdate,
}) => {
  const [section, setSection] = useState<
    'technical' | 'hr' | 'aptitude' | 'mock' | 'readiness'
  >('technical');

  // Practice / Mock interview state
  const [selectedTopic, setSelectedTopic] = useState(TECH_TOPICS[0]);
  const [activeQuestion, setActiveQuestion] = useState<{
    question: string;
    focusArea: string;
    keyRubricPoints: string[];
  } | null>(null);
  const [candidateAnswer, setCandidateAnswer] = useState('');
  const [evalResult, setEvalResult] = useState<{
    score: number;
    clarityFeedback: string;
    technicalDepthFeedback: string;
    revisedSampleAnswer: string;
    nextFollowUpQuestion: string;
  } | null>(null);
  const [loadingQuestion, setLoadingQuestion] = useState(false);
  const [evaluating, setEvaluating] = useState(false);

  // Timed Aptitude Test state
  const [aptTopic, setAptTopic] = useState(APTITUDE_TOPICS[0]);
  const [aptQuestions, setAptQuestions] = useState<AssessmentQuestion[]>([]);
  const [aptAnswers, setAptAnswers] = useState<Record<number, number>>({});
  const [aptSecondsLeft, setAptSecondsLeft] = useState(300);
  const [aptRunning, setAptRunning] = useState(false);
  const [aptSubmitted, setAptSubmitted] = useState<{
    score: number;
    maxScore: number;
    percentage: number;
    feedback: string;
  } | null>(null);
  const [loadingApt, setLoadingApt] = useState(false);

  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!aptRunning || aptSecondsLeft <= 0) return;
    const timer = setInterval(() => {
      setAptSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [aptRunning, aptSecondsLeft]);

  const handleLoadDrillQuestion = async (
    track: 'Technical' | 'HR' | 'Profile-Based',
    topic: string
  ) => {
    setLoadingQuestion(true);
    setError(null);
    setEvalResult(null);
    setCandidateAnswer('');
    try {
      const res = await apiGeneratePlacementQuestion({ track, topic });
      setActiveQuestion(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to generate practice question.'
      );
    } finally {
      setLoadingQuestion(false);
    }
  };

  const handleEvaluateAnswer = async (
    interviewType: 'Technical' | 'HR' | 'Profile-Based',
    topic: string
  ) => {
    if (!activeQuestion || !candidateAnswer.trim()) return;
    setEvaluating(true);
    setError(null);
    try {
      const res = await apiEvaluatePlacementAnswer({
        interviewType,
        topic,
        question: activeQuestion.question,
        candidateAnswer: candidateAnswer.trim(),
      });
      setEvalResult(res.evaluation);
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to evaluate answer.');
    } finally {
      setEvaluating(false);
    }
  };

  const handleStartAptitudeTest = async () => {
    setLoadingApt(true);
    setError(null);
    setAptAnswers({});
    setAptSubmitted(null);
    try {
      const res = await apiGenerateAssessment({
        category: 'Aptitude',
        topic: aptTopic,
        questionCount: 5,
      });
      setAptQuestions(res.questions);
      setAptSecondsLeft(300);
      setAptRunning(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to start aptitude practice.'
      );
    } finally {
      setLoadingApt(false);
    }
  };

  const handleSubmitAptitude = async () => {
    setAptRunning(false);
    setError(null);
    try {
      const ans = aptQuestions.map((_, i) => aptAnswers[i] ?? -1);
      const res = await apiSubmitAssessment({
        category: 'Aptitude',
        topic: aptTopic,
        questions: aptQuestions,
        answers: ans,
      });
      setAptSubmitted({
        score: res.score,
        maxScore: res.maxScore,
        percentage: res.percentage,
        feedback: res.feedback,
      });
      onWorkspaceUpdate(res.workspace);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to submit aptitude test.'
      );
    }
  };

  const mins = Math.floor(aptSecondsLeft / 60);
  const secs = String(aptSecondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-medium text-indigo-700">
          AI Placement Preparation Center
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl text-balance">
          Technical, HR, aptitude, and profile-based mock interviews
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Practice core CS fundamentals, structured HR storytelling, timed aptitude drills, and contextual AI mock rounds calibrated to {workspace.profile.targetRole}.
        </p>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit">
        {(
          [
            { id: 'technical', label: 'A. Technical Prep' },
            { id: 'hr', label: 'B. HR & Behavioral' },
            { id: 'aptitude', label: 'C. Timed Aptitude' },
            { id: 'mock', label: 'D. AI Mock Interview' },
            { id: 'readiness', label: 'E. Placement Readiness' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setSection(t.id);
              setActiveQuestion(null);
              setEvalResult(null);
              setError(null);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              section === t.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700">
          {error}
        </div>
      )}

      {/* A. Technical / B. HR / D. Profile-Based AI Mock Interview */}
      {(section === 'technical' || section === 'hr' || section === 'mock') && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">
              {section === 'technical'
                ? 'Core CS & Domain Topics'
                : section === 'hr'
                ? 'HR & Behavioral Themes'
                : 'Profile-Anchored Simulation'}
            </h2>

            {section === 'technical' && (
              <div className="space-y-1.5">
                {TECH_TOPICS.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedTopic(t)}
                    className={`w-full rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                      selectedTopic === t
                        ? 'bg-[#EEF2FF] font-semibold text-indigo-900'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}

            {section === 'hr' && (
              <div className="space-y-1.5">
                {[
                  'Team Conflict & Ownership',
                  'Failure & Recovery Story',
                  'Why This Role & Company',
                  'Handling Tight Deadlines',
                ].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setSelectedTopic(t)}
                    className={`w-full rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                      selectedTopic === t
                        ? 'bg-[#EEF2FF] font-semibold text-indigo-900'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}

            {section === 'mock' && (
              <p className="text-xs leading-relaxed text-slate-600">
                Questions are dynamically crafted from your saved projects (
                {workspace.projects.map((p) => p.title).join(', ')}) and your target role ({workspace.profile.targetRole}).
              </p>
            )}

            <button
              type="button"
              disabled={loadingQuestion}
              onClick={() =>
                handleLoadDrillQuestion(
                  section === 'technical'
                    ? 'Technical'
                    : section === 'hr'
                    ? 'HR'
                    : 'Profile-Based',
                  section === 'mock' ? workspace.profile.targetRole : selectedTopic
                )
              }
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2.5 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-60"
            >
              {loadingQuestion ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Preparing Question...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Start Interview Question
                </>
              )}
            </button>
          </div>

          <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            {!activeQuestion ? (
              <div className="py-10 text-center space-y-2">
                <MessageSquareText className="mx-auto h-8 w-8 text-slate-300" />
                <div className="text-sm font-medium text-slate-800">
                  Ready when you are
                </div>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Select a focus area and click &ldquo;Start Interview Question&rdquo;. Your evaluated answers directly feed into your Interview Preparation &amp; Communication readiness scores.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div>
                  <div className="text-xs text-slate-500">
                    Focus: {activeQuestion.focusArea}
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-slate-900">
                    “{activeQuestion.question}”
                  </h3>
                  <div className="mt-2 text-[11px] text-slate-500">
                    Evaluation criteria: {activeQuestion.keyRubricPoints.join(' · ')}
                  </div>
                </div>

                <textarea
                  rows={5}
                  value={candidateAnswer}
                  onChange={(e) => setCandidateAnswer(e.target.value)}
                  placeholder="Write your full structured interview response..."
                  className="w-full rounded-lg border border-slate-200 bg-slate-50/50 p-3.5 text-sm text-slate-900 focus:border-indigo-600 focus:bg-white focus:outline-none resize-none"
                />

                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={evaluating || !candidateAnswer.trim()}
                    onClick={() =>
                      handleEvaluateAnswer(
                        section === 'technical'
                          ? 'Technical'
                          : section === 'hr'
                          ? 'HR'
                          : 'Profile-Based',
                        section === 'mock'
                          ? workspace.profile.targetRole
                          : selectedTopic
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {evaluating ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Scoring Response...
                      </>
                    ) : (
                      <>
                        <Send className="h-3.5 w-3.5" />
                        Submit &amp; Score Answer
                      </>
                    )}
                  </button>
                </div>

                {evalResult && (
                  <div className="rounded-xl border border-indigo-200 bg-[#EEF2FF]/40 p-5 space-y-4 text-xs">
                    <div className="flex items-center justify-between border-b border-indigo-100 pb-3">
                      <span className="font-semibold text-indigo-950">
                        Panelist Evaluation
                      </span>
                      <span className="font-mono text-base font-semibold text-indigo-800 tabular-nums">
                        {evalResult.score} / 100
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <div className="font-medium text-slate-500">
                          Clarity &amp; Communication
                        </div>
                        <p className="mt-1 text-slate-700 leading-relaxed">
                          {evalResult.clarityFeedback}
                        </p>
                      </div>
                      <div>
                        <div className="font-medium text-slate-500">
                          Technical / Structural Depth
                        </div>
                        <p className="mt-1 text-slate-700 leading-relaxed">
                          {evalResult.technicalDepthFeedback}
                        </p>
                      </div>
                    </div>
                    <div className="border-t border-indigo-100 pt-3">
                      <div className="font-medium text-slate-500">
                        Upgraded Model Response
                      </div>
                      <p className="mt-1 text-slate-800 leading-relaxed">
                        {evalResult.revisedSampleAnswer}
                      </p>
                    </div>
                    <div className="border-t border-indigo-100 pt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <span className="font-semibold text-slate-900">
                          Contextual Follow-Up:{' '}
                        </span>
                        <span className="text-slate-700">
                          {evalResult.nextFollowUpQuestion}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveQuestion({
                            question: evalResult.nextFollowUpQuestion,
                            focusArea: 'Follow-Up Probe',
                            keyRubricPoints: ['Depth', 'Trade-offs', 'Clarity'],
                          });
                          setCandidateAnswer('');
                          setEvalResult(null);
                        }}
                        className="rounded-lg bg-white border border-indigo-200 px-3 py-1.5 text-[11px] font-medium text-indigo-800 hover:bg-indigo-50 whitespace-nowrap shrink-0"
                      >
                        Answer Follow-Up
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* C. Timed Aptitude Practice */}
      {section === 'aptitude' && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4">
            <div className="flex flex-wrap items-center gap-2">
              {APTITUDE_TOPICS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setAptTopic(t)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
                    aptTopic === t
                      ? 'border-indigo-600 bg-[#EEF2FF] text-indigo-900'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              {aptRunning && (
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-slate-800 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-indigo-600" />
                  {mins}:{secs}
                </span>
              )}
              <button
                type="button"
                disabled={loadingApt}
                onClick={handleStartAptitudeTest}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#4338CA] px-4 py-2 text-xs font-medium text-white hover:bg-[#3730A3] disabled:opacity-60 whitespace-nowrap"
              >
                {loadingApt ? 'Generating...' : 'Start 5-Min Timed Practice'}
              </button>
            </div>
          </div>

          {aptQuestions.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-500">
              Select Quantitative, Logical Reasoning, or Verbal Ability and start a timed 5-question check.
            </div>
          ) : (
            <div className="space-y-5">
              {aptQuestions.map((q, qIdx) => (
                <div key={q.id || qIdx} className="space-y-2">
                  <div className="text-xs font-semibold text-slate-900">
                    {qIdx + 1}. {q.question}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {q.options.map((opt, oIdx) => {
                      const chosen = aptAnswers[qIdx] === oIdx;
                      const isCorrect = q.correctIndex === oIdx;
                      let cls =
                        'border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
                      if (aptSubmitted) {
                        if (isCorrect)
                          cls = 'border-emerald-300 bg-emerald-50 text-emerald-900';
                        else if (chosen)
                          cls = 'border-red-300 bg-red-50 text-red-900';
                      } else if (chosen) {
                        cls = 'border-indigo-600 bg-[#EEF2FF] text-indigo-900 font-medium';
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={Boolean(aptSubmitted)}
                          onClick={() =>
                            setAptAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                          }
                          className={`rounded-lg border px-3 py-2 text-left text-xs ${cls}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {aptSubmitted && (
                    <p className="text-xs text-slate-600 flex items-start gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-slate-500" />
                      <span>{q.explanation}</span>
                    </p>
                  )}
                </div>
              ))}

              {!aptSubmitted ? (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleSubmitAptitude}
                    className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    Submit Timed Test
                  </button>
                </div>
              ) : (
                <div className="rounded-lg border border-indigo-200 bg-[#EEF2FF]/60 p-4 text-xs flex justify-between items-center">
                  <span className="text-slate-800">{aptSubmitted.feedback}</span>
                  <span className="font-mono font-semibold text-indigo-900 tabular-nums">
                    {aptSubmitted.score}/{aptSubmitted.maxScore} ({aptSubmitted.percentage}%)
                  </span>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* E. Placement Readiness Summary */}
      {section === 'readiness' && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          <div className="lg:col-span-6 rounded-xl border border-slate-200 bg-white p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Placement Readiness Breakdown
              </h2>
              <p className="text-xs text-slate-500">
                Overall score: <span className="font-mono font-semibold text-slate-900">{workspace.readiness.overallScore}/100</span>
              </p>
            </div>
            <ReadinessDimensionBars dimensions={workspace.readiness.dimensions} />
          </div>

          <div className="lg:col-span-6 space-y-6">
            <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3 text-xs">
              <div className="font-semibold text-slate-900 text-sm">
                Identified Weaknesses &amp; Next Actions
              </div>
              <ul className="space-y-1.5 text-slate-700">
                {workspace.readiness.weaknesses.map((w, i) => (
                  <li key={i}>• {w}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-3.5 text-xs font-semibold text-slate-900">
                Recent Mock Interview Rounds
              </div>
              {workspace.mockInterviews.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No mock interviews completed yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {workspace.mockInterviews.map((m) => (
                    <div
                      key={m.id}
                      className="px-5 py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-slate-900 truncate">
                          {m.interviewType} · {m.topic}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {m.question}
                        </div>
                      </div>
                      <span className="font-mono font-semibold text-indigo-700 tabular-nums shrink-0">
                        {m.score ?? '—'}/100
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
